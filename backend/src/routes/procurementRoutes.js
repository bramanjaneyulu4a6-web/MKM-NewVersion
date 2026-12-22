

 

import express from "express";
import mongoose from "mongoose";
import { authorize } from "../middleware/auth.js";
import {
  Distribution,
  GodownStock,
  GodownReceipt,
  Indent,
  IndentRequest,
  Notification,
   PurchaseOrder,
  Supplier,
  SupplierPayment
} from "../models/FlowModels.js";

import { StockItem } from "../models/InventoryModels.js";

export const procurementRoutes = express.Router();
const adminOnly = authorize(["admin"]);
const anyUser = authorize(["admin", "user"]);

// --- STOCK UTILITY & VALIDATION ROUTES ---

/**
 * @route   GET /api/procurement/stock-balance
 * @desc    Checks available quantity in a specific godown.
 */
procurementRoutes.get("/stock-balance", anyUser, async (req, res) => {
  try {
    const { godownId, stockItemId } = req.query;
    
    if (!godownId || !stockItemId) {
      return res.status(400).json({ message: "Missing godownId or stockItemId" });
    }

    const stock = await GodownStock.findOne({ godownId, stockItemId });
    
    res.json({ 
      availableQty: stock ? stock.qtyBaseUnit : 0 
    });
  } catch (error) {
    res.status(500).json({ message: "Balance check failed", error: error.message });
  }
});

/**
 * @route   GET /api/procurement/my-stock
 * @desc    Fetch user-specific godown stock with full item details.
 */
procurementRoutes.get("/my-stock", anyUser, async (req, res) => {
  try {
    const userGodownId = req.user.godownId; 
    if (!userGodownId) {
      return res.status(403).json({ message: "No Godown assigned to this user." });
    }

    const docs = await GodownStock.find({ godownId: userGodownId })
      .populate({
        path: "stockItemId",
        populate: [
          { path: "unitId", select: "symbol" },
          { path: "stockGroupId", select: "name" } // Integrated Group for Client Web
        ]
      });
      
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: "Fetch failed", error: error.message });
  }
});

// --- INDENT ROUTES ---


// CREATE AN INDENT LOG FROM PRODUCTS SELECTED IN THE PRODUCT-WISE COLLECTION.
// Request items track convertedQty so each requested quantity is converted once.

procurementRoutes.post(
  "/indents/from-approved-requests",
  adminOnly,
  async (req, res) => {
    const session = await mongoose.startSession();

    try {
      const selectedItems = Array.isArray(req.body.items)
        ? req.body.items
        : [];

      if (!selectedItems.length) {
        return res.status(400).json({
          message: "Select at least one product."
        });
      }

      let createdIndent = null;
      let closedOnly = false;

      await session.withTransaction(async () => {
        const indentItems = [];
        const sourceRequestIds = new Set();
        const processedProducts = new Set();

        const stockItemIds = selectedItems.map((item) =>
          String(item.stockItemId || "")
        );

        for (const id of stockItemIds) {
          if (!mongoose.isValidObjectId(id)) {
            throw new Error("Invalid product selected.");
          }
        }

        if (new Set(stockItemIds).size !== stockItemIds.length) {
          throw new Error("Duplicate product submitted.");
        }

        // Load all relevant requests once, so changes to different
        // products in the same request are saved together.
        const requests = await IndentRequest.find({
          status: { $nin: ["rejected"] },
          "items.stockItemId": { $in: stockItemIds }
        })
          .sort({ createdAt: 1, _id: 1 })
          .session(session);

        for (const selected of selectedItems) {
          const stockItemId = String(selected.stockItemId);
          const godownEntries = Array.isArray(selected.godownQuantities)
            ? selected.godownQuantities
            : [];

          if (!godownEntries.length) {
            throw new Error("Add at least one godown quantity.");
          }

          const indentItem = {
            stockItemId,
            godownQuantities: [],
            orderedQty: 0,
            unitPrice: 0,
            amount: 0,
            receivedQty: 0
          };

          const processedGodowns = new Set();

          for (const entry of godownEntries) {
            const godownId = String(entry.godownId || "");
            const targetQty = Number(
              entry.qty ?? entry.approvedQty ?? 0
            );

            const source =
              entry.source ||
              (entry.isAdditional ? "admin-created" : "user-request");

            if (
              !mongoose.isValidObjectId(godownId) ||
              !Number.isFinite(targetQty) ||
              targetQty < 0
            ) {
              throw new Error("Invalid godown quantity.");
            }

            if (!["user-request", "admin-created"].includes(source)) {
              throw new Error("Invalid quantity source.");
            }

            if (processedGodowns.has(godownId)) {
              throw new Error(
                "Duplicate godown allocation for a product."
              );
            }

            processedGodowns.add(godownId);

            // Admin-created quantities do not modify user requests.
            if (source === "admin-created") {
              if (targetQty > 0) {
                indentItem.godownQuantities.push({
                  godownId,
                  approvedQty: targetQty,
                  source: "admin-created",
                  requestAllocations: [],
                  adminConfirmedQty: 0,
                  adminConfirmedAt: null,
                  adminConfirmedBy: null,
                  receivedQty: 0
                });

                indentItem.orderedQty += targetQty;
              }

              continue;
            }

            // Find every outstanding request for this product
            // and this godown.
            const outstandingItems = [];

            for (const request of requests) {
              if (String(request.godownId) !== godownId) continue;

              for (const requestItem of request.items) {
                if (
                  String(requestItem.stockItemId) !== stockItemId ||
                  requestItem.status === "rejected"
                ) {
                  continue;
                }

                const requested = Number(
                  requestItem.qtyBaseUnit || 0
                );

                const converted = Number(
                  requestItem.convertedQty || 0
                );

                const closed = Number(
                  requestItem.closedQty || 0
                );

                const remaining = Math.max(
                  0,
                  requested - converted - closed
                );

                if (remaining > 0.000001) {
                  outstandingItems.push({
                    request,
                    requestItem,
                    remaining
                  });
                }
              }
            }

            const availableQty = outstandingItems.reduce(
              (sum, item) => sum + item.remaining,
              0
            );

            if (targetQty > 0 && availableQty <= 0.000001) {
              throw new Error(
                `No outstanding user request exists for this product in godown ${godownId}. Use an admin-created allocation for additional stock.`
              );
            }

            // Only the original requested quantity is linked to
            // requestAllocations. Any extra approved quantity is
            // part of the indent but is not attributed to a request.
            let toConvert = Math.min(targetQty, availableQty);

            const allocation = {
              godownId,
              approvedQty: targetQty,
              source: "user-request",
              requestAllocations: [],
              adminConfirmedQty: 0,
              adminConfirmedAt: null,
              adminConfirmedBy: null,
              receivedQty: 0
            };

            // Process requests oldest first.
            // Close every unused quantity so nothing remains
            // available for a future conversion.
            for (const item of outstandingItems) {
              const take = Math.min(item.remaining, toConvert);
              const close = item.remaining - take;

              if (take > 0.000001) {
                item.requestItem.convertedQty =
                  Number(item.requestItem.convertedQty || 0) + take;

                allocation.requestAllocations.push({
                  requestId: item.request._id,
                  qty: take,
                  receivedQty: 0
                });

                sourceRequestIds.add(String(item.request._id));
                toConvert -= take;
              }

              if (close > 0.000001) {
                item.requestItem.closedQty =
                  Number(item.requestItem.closedQty || 0) + close;
              }

              // This request item is now fully accounted for:
              // converted quantity + closed quantity = requested quantity.
              item.requestItem.status = "converted";
            }

            if (toConvert > 0.000001) {
              throw new Error(
                "Unable to process the complete approved quantity."
              );
            }

            // A zero quantity closes the request, but does not
            // create a zero-quantity indent allocation.
            if (targetQty > 0) {
              indentItem.godownQuantities.push(allocation);
              indentItem.orderedQty += targetQty;
            }
          }

          if (indentItem.orderedQty > 0) {
            indentItems.push(indentItem);
          }
        }

        // Save all modified requests, including requests where
        // the admin entered zero or decreased the requested quantity.
        for (const request of requests) {
          await request.save({ session });
        }

        // If all quantities were zero, commit the request closures
        // without creating an empty Indent Log.
        if (!indentItems.length) {
          closedOnly = true;
          return;
        }

        const [indent] = await Indent.create(
          [
            {
              indentNo: `IND-${Date.now()}`,
              createdBy: req.user.sub,
              sourceRequestIds: Array.from(sourceRequestIds),
              items: indentItems,
              totalAmount: 0,
              status: "pending"
            }
          ],
          { session }
        );

        createdIndent = indent;
      });

      return res.status(201).json({
        success: true,
        message: closedOnly
          ? "Outstanding request quantities have been closed. No Indent Log was created because all quantities were zero."
          : "Quantities finalized and Indent Log created successfully.",
        indent: createdIndent
      });

    } catch (error) {
      console.error("Indent conversion error:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Indent conversion failed."
      });

    } finally {
      await session.endSession();
    }
  }
);

procurementRoutes.get("/indents", adminOnly, async (_req, res) => {
  try {
    const indents = await Indent.find().sort({ createdAt: -1 });
    res.json(indents);
  } catch (error) {
    res.status(500).json({ message: "Fetch failed", error: error.message });
  }
});

procurementRoutes.get("/indents/:id/preview", adminOnly, async (req, res) => {
  try {
    const indent = await Indent.findById(req.params.id).populate("items.stockItemId");
    if (!indent) return res.status(404).json({ message: "Indent not found" });
    return res.json(indent);
  } catch (error) {
    res.status(500).json({ message: "Preview failed", error: error.message });
  }
});

procurementRoutes.post("/indents", adminOnly, async (req, res) => {
  try {
    const totalAmount = (req.body.items || []).reduce(
      (sum, it) => sum + (it.amount || it.orderedQty * it.unitPrice || 0), 
      0
    );
    const indent = await Indent.create({
      indentNo: `IND-${Date.now()}`,
      createdBy: req.user.sub,
      items: (req.body.items || []).map((item) => ({
  ...item,
  godownQuantities: (item.godownQuantities || []).map((entry) => ({
    ...entry,
    source: "admin-created",
    requestAllocations: []
  }))
})),
      totalAmount
    });
    res.status(201).json(indent);
  } catch (error) {
    res.status(500).json({ message: "Indent creation failed", error: error.message });
  }
});


// UPDATE GODOWN-WISE QUANTITIES IN CONSOLIDATED INDENT LOG


procurementRoutes.patch(
  "/indents/:id/godown-quantities",
  adminOnly,
  async (req, res) => {
    try {
      const { items } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: "Please provide product quantities."
        });
      }

      const indent = await Indent.findById(req.params.id);

      if (!indent) {
        return res.status(404).json({
          message: "Indent not found."
        });
      }

      if (indent.status !== "pending") {
        return res.status(400).json({
          message: "Godown quantities can only be edited before marking the indent as purchased."
        });
      }

      const processedProducts = new Set();

      for (const updatedItem of items) {
        const stockItemId = String(updatedItem.stockItemId || "");

        if (
          !mongoose.isValidObjectId(stockItemId) ||
          !Array.isArray(updatedItem.godownQuantities)
        ) {
          return res.status(400).json({
            message: "Invalid product or godown quantities."
          });
        }

        if (processedProducts.has(stockItemId)) {
          return res.status(400).json({
            message: "Duplicate product submitted."
          });
        }

        processedProducts.add(stockItemId);

        const indentItem = indent.items.find(
          (item) =>
            String(item.stockItemId) === stockItemId
        );

        if (!indentItem) {
          return res.status(400).json({
            message: "Product does not belong to this indent."
          });
        }

        const processedGodowns = new Set();

        for (const updatedGodown of updatedItem.godownQuantities) {
          const godownId = String(updatedGodown.godownId || "");
          const quantity = Number(
            updatedGodown.approvedQty ?? updatedGodown.qty
          );

          if (
            !mongoose.isValidObjectId(godownId) ||
            !Number.isFinite(quantity) ||
            quantity < 0
          ) {
            return res.status(400).json({
              message: "Invalid godown or quantity."
            });
          }

          if (processedGodowns.has(godownId)) {
            return res.status(400).json({
              message: "Duplicate godown allocation for this product."
            });
          }

          processedGodowns.add(godownId);

          const existingEntry = indentItem.godownQuantities.find(
            (entry) =>
              String(entry.godownId) === godownId
          );

          if (existingEntry) {
            // Determine the original allocation source.
            const existingSource =
              existingEntry.source ||
              (
                existingEntry.requestAllocations?.length
                  ? "user-request"
                  : "admin-created"
              );

            // Never change an existing user-request allocation.
            if (existingSource === "user-request") {
              const originalQty = Number(
                existingEntry.approvedQty || 0
              );

              if (Math.abs(quantity - originalQty) > 0.000001) {
                return res.status(400).json({
                  message:
                    "User-request quantities cannot be changed while adding additional godowns."
                });
              }

              // Preserve the original request allocation and source.
              existingEntry.source = "user-request";
            } else {
              // Existing admin-created allocation can be edited.
              existingEntry.source = "admin-created";
              existingEntry.approvedQty = quantity;
              existingEntry.requestAllocations = [];
            }
          } else {
            // A new godown added by admin always follows
            // the admin-created indent workflow.
            indentItem.godownQuantities.push({
              godownId,
              approvedQty: quantity,
              source: "admin-created",
              requestAllocations: [],
              adminConfirmedQty: 0,
              adminConfirmedAt: null,
              adminConfirmedBy: null,
              receivedQty: 0
            });
          }
        }

        // Recalculate product quantity using all godown allocations.
        indentItem.orderedQty =
          indentItem.godownQuantities.reduce(
            (sum, entry) =>
              sum + Number(entry.approvedQty || 0),
            0
          );

        // Recalculate product amount.
        indentItem.amount =
          indentItem.orderedQty *
          Number(indentItem.unitPrice || 0);
      }

      // Recalculate complete indent amount.
      indent.totalAmount = indent.items.reduce(
        (sum, item) =>
          sum + Number(item.amount || 0),
        0
      );

      await indent.save();

      return res.json({
        success: true,
        message:
          "Godown quantities updated. Additional godowns have been added as admin-created allocations.",
        indent
      });

    } catch (error) {
      console.error("Godown quantity update error:", error);

      return res.status(500).json({
        message: "Quantity update failed.",
        error: error.message
      });
    }
  }
);





procurementRoutes.post(
  "/indents/:id/mark-purchased",
  adminOnly,
  async (req, res) => {
    try {
      const indent = await Indent.findById(req.params.id);

      if (!indent) {
        return res.status(404).json({
          message: "Indent not found."
        });
      }

      if (indent.status !== "pending") {
        return res.status(400).json({
          message: "This indent has already been processed."
        });
      }

      // Validate that at least one product has a positive quantity
      const validItems = indent.items.filter(
        (item) => Number(item.orderedQty) > 0
      );

      if (!validItems.length) {
        return res.status(400).json({
          message: "Cannot mark purchased. No approved quantities available."
        });
      }

      // Validate godown-wise quantities
      for (const item of validItems) {
        const godownTotal = item.godownQuantities.reduce(
          (sum, entry) => sum + Number(entry.approvedQty || 0),
          0
        );

        if (Math.abs(godownTotal - Number(item.orderedQty)) > 0.0001) {
          return res.status(400).json({
            message: "Godown-wise quantities do not match the product total."
          });
        }
      }

      indent.status = "purchased";
      await indent.save();

      res.json({
        message: "Indent marked as purchased successfully.",
        indent
      });

    } catch (error) {
      res.status(500).json({
        message: "Update failed.",
        error: error.message
      });
    }
  }
);

// --- PURCHASE ORDER ROUTES ---


// ADMIN: Confirm stock received from supplier, product-wise and godown-wise
// ADMIN: Confirm supplier quantity for both allocation sources.
procurementRoutes.patch(
  "/purchase-orders/:id/confirm-supplier-receipt",
  adminOnly,
  async (req, res) => {
    try {
      const { items } = req.body;

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: "Please provide supplier-confirmed quantities."
        });
      }

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid Purchase Order ID."
        });
      }

      const purchaseOrder = await PurchaseOrder.findById(req.params.id);

      if (!purchaseOrder) {
        return res.status(404).json({
          message: "Purchase order not found."
        });
      }

      if (["received", "distributed"].includes(purchaseOrder.status)) {
        return res.status(400).json({
          message: "This Purchase Order has already been completed."
        });
      }

      const indent = await Indent.findById(purchaseOrder.indentId);

      if (!indent) {
        return res.status(404).json({
          message: "Related indent not found."
        });
      }

      const seen = new Set();

      for (const item of items) {
        const stockItemId = String(item.stockItemId || "");
        const godownId = String(item.godownId || "");
        const qty = Number(item.adminConfirmedQty);

        if (
          !mongoose.isValidObjectId(stockItemId) ||
          !mongoose.isValidObjectId(godownId) ||
          !Number.isFinite(qty) ||
          qty < 0
        ) {
          return res.status(400).json({
            message: "Invalid product, godown, or confirmed quantity."
          });
        }

        const key = `${stockItemId}_${godownId}`;

        if (seen.has(key)) {
          return res.status(400).json({
            message: "Duplicate product and godown entry."
          });
        }

        seen.add(key);

        const poItem = purchaseOrder.items.find(
          (entry) =>
            String(entry.stockItemId) === stockItemId
        );

        if (!poItem) {
          return res.status(400).json({
            message: "Product does not belong to this Purchase Order."
          });
        }

        const godownEntry = poItem.godownQuantities.find(
          (entry) =>
            String(entry.godownId) === godownId
        );

        if (!godownEntry) {
          return res.status(400).json({
            message: "This product is not allocated to the selected godown."
          });
        }

        const source =
          godownEntry.source ||
          (
            godownEntry.requestAllocations?.length > 0
              ? "user-request"
              : "admin-created"
          );

        if (!["user-request", "admin-created"].includes(source)) {
          return res.status(400).json({
            message: "Invalid godown allocation source."
          });
        }

        if (qty > Number(godownEntry.approvedQty || 0) + 0.000001) {
          return res.status(400).json({
            message: "Supplier-confirmed quantity cannot exceed the approved quantity."
          });
        }

        // Do not allow confirmation changes after physical receipt.
        const existingReceipt = await GodownReceipt.findOne({
          purchaseOrderId: purchaseOrder._id,
          godownId
        });

        if (existingReceipt) {
          return res.status(400).json({
            message: `Physical receipt has already been submitted for godown ${godownId}.`
          });
        }

        // Preserve source and requestAllocations.
        godownEntry.source = source;

        godownEntry.adminConfirmedQty = qty;
        godownEntry.adminConfirmedAt = new Date();
        godownEntry.adminConfirmedBy = req.user.sub;
      }

      await purchaseOrder.save();

      return res.json({
        success: true,
        message: "Supplier quantities confirmed successfully.",
        purchaseOrder
      });

    } catch (error) {
      console.error("Supplier receipt confirmation error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to confirm supplier quantities.",
        error: error.message
      });
    }
  }
);


/**
 * @route   GET /api/procurement/my-pending-receipts
 * @desc    Get supplier-confirmed products for the logged-in user's godown.
 */


/**
 * @route   GET /api/procurement/my-pending-receipts
 * @desc    Get all PO products allocated to the logged-in user's godown.
 *          Both user-request and admin-created allocations are included.
 */
procurementRoutes.get(
  "/my-pending-receipts",
  anyUser,
  async (req, res) => {
    try {
      const userGodownId = req.user.godownId;

      if (!userGodownId) {
        return res.status(403).json({
          message: "No Godown assigned to this user."
        });
      }

      const purchaseOrders = await PurchaseOrder.find({
        "items.godownQuantities.godownId": userGodownId
      })
        .populate({
          path: "indentId",
          select: "indentNo createdAt sourceRequestIds status"
        })
        .populate({
          path: "items.stockItemId",
          populate: [
            { path: "unitId", select: "symbol name" },
            { path: "stockGroupId", select: "name" }
          ]
        })
        .sort({ createdAt: -1 });

      const receipts = [];

      for (const po of purchaseOrders) {
        const existingReceipt = await GodownReceipt.findOne({
          purchaseOrderId: po._id,
          godownId: userGodownId
        }).select("_id status createdAt");

        const poObject = po.toObject();

        // Include every positive allocation for this user's godown.
        // Do not filter by source or supplier confirmation.
        const godownItems = poObject.items
          .map((item) => {
            const godownEntry = (
              item.godownQuantities || []
            ).find(
              (entry) =>
                String(entry.godownId) === String(userGodownId) &&
                Number(entry.approvedQty || 0) > 0
            );

            if (!godownEntry) return null;

            return {
              ...item,
              godownQuantities: [godownEntry]
            };
          })
          .filter(Boolean);
if (!godownItems.length) continue;

        const pastReceipts = await GodownReceipt.find({
          purchaseOrderId: po._id,
          godownId: userGodownId
        }).select("items.stockItemId");

        const finalizedItemIds = new Set(
          pastReceipts.flatMap((r) =>
            (r.items || []).map((it) => String(it.stockItemId))
          )
        );

        const allItemsReceived = godownItems.every((item) => {
          const sId = String(item.stockItemId?._id || item.stockItemId);
          const entry = item.godownQuantities[0];
          return finalizedItemIds.has(sId) || Number(entry.receivedQty || 0) > 0;
        });

        poObject.items = godownItems.map((item) => {
          const sId = String(item.stockItemId?._id || item.stockItemId);
          return {
            ...item,
            itemFinalized:
              finalizedItemIds.has(sId) ||
              Number(item.godownQuantities[0]?.receivedQty || 0) > 0
          };
        });
        poObject.receiptSubmitted = allItemsReceived;
        poObject.receiptId = existingReceipt?._id || null;
        poObject.receiptDate = existingReceipt?.createdAt || null;

        receipts.push(poObject);
      }

      return res.json(receipts);

    } catch (error) {
      console.error("Pending godown receipts error:", error);

      return res.status(500).json({
        message: "Failed to fetch godown receipts.",
        error: error.message
      });
    }
  }
);




/**
 * @route   POST /api/procurement/purchase-orders/:id/godown-receipt
 * @desc    Submit final physical received quantities for the user's godown.
 */

/**
 * @route   POST /api/procurement/purchase-orders/:id/godown-receipt
 * @desc    Submit final physical received quantities for the user's godown.


/**
 * @route   POST /api/procurement/purchase-orders/:id/godown-receipt
 * @desc    Submit actual physical received quantities for the user's godown.
 */
procurementRoutes.post(
  "/purchase-orders/:id/godown-receipt",
  anyUser,
  async (req, res) => {
    const session = await mongoose.startSession();

    try {
      const userGodownId = req.user.godownId;
      const userId = req.user.sub;
      const { items, remarks = "" } = req.body;

      if (!userGodownId) {
        return res.status(403).json({
          message: "No Godown assigned to this user."
        });
      }

      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid Purchase Order ID."
        });
      }

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          message: "Please enter the physical received quantities."
        });
      }

      let submittedReceipt = null;

      await session.withTransaction(async () => {
        const purchaseOrder = await PurchaseOrder.findById(
          req.params.id
        ).session(session);

        if (!purchaseOrder) {
          throw new Error("Purchase order not found.");
        }

        const indent = await Indent.findById(
          purchaseOrder.indentId
        ).session(session);

        if (!indent) {
          throw new Error("Related indent not found.");
        }

      // Check which products were already finalized in previous submissions for this godown.
        const pastReceipts = await GodownReceipt.find({
          purchaseOrderId: purchaseOrder._id,
          godownId: userGodownId
        }).session(session);

        const finalizedItemIds = new Set(
          pastReceipts.flatMap((r) =>
            (r.items || []).map((it) => String(it.stockItemId))
          )
        );

        const expectedMap = new Map();

        for (const poItem of purchaseOrder.items) {
          const godownEntry = poItem.godownQuantities.find(
            (entry) =>
              String(entry.godownId) === String(userGodownId)
          );

          const stockItemIdStr = String(poItem.stockItemId);
          const approvedQty = Number(godownEntry?.approvedQty || 0);
          const alreadyFinalized =
            finalizedItemIds.has(stockItemIdStr) ||
            Number(godownEntry?.receivedQty || 0) > 0;

          if (!godownEntry || approvedQty <= 0 || alreadyFinalized) {
            continue;
          }

          const allocationSource =
            godownEntry.source ||
            (
              godownEntry.requestAllocations?.length > 0
                ? "user-request"
                : "admin-created"
            );

          if (
            !["user-request", "admin-created"].includes(
              allocationSource
            )
          ) {
            throw new Error("Invalid godown allocation source.");
          }

          expectedMap.set(stockItemIdStr, {
            stockItemId: stockItemIdStr,
            poItem,
            godownEntry,
            approvedQty,
            allocationSource
          });
        }

        if (!expectedMap.size) {
          throw new Error(
            "All approved products have already been received and finalized for your godown."
          );
        }

        // Validate submitted physical quantities (allows less than, equal to, or more than approved).
        const submittedMap = new Map();

        for (const item of items) {
          const stockItemId = String(item.stockItemId || "");
          const physicalQty = Number(item.physicalReceivedQty);

          if (
            !mongoose.isValidObjectId(stockItemId) ||
            !Number.isFinite(physicalQty) ||
            physicalQty <= 0
          ) {
            throw new Error(
              "Physical received quantity must be greater than zero."
            );
          }

          if (submittedMap.has(stockItemId)) {
            throw new Error("Duplicate product submitted.");
          }

          const expected = expectedMap.get(stockItemId);
          if (!expected) {
            throw new Error(
              "This product has already been finalized or is not allocated to your godown."
            );
          }

          submittedMap.set(stockItemId, physicalQty);
        }

        const receiptItems = [];

        // Set final physical quantity once for each submitted product.
        for (const [stockItemId, physicalReceivedQty] of submittedMap.entries()) {
          const expected = expectedMap.get(stockItemId);

          const adminConfirmedQty =
            expected.godownEntry.adminConfirmedAt
              ? Number(expected.godownEntry.adminConfirmedQty || 0)
              : expected.approvedQty;

          receiptItems.push({
            stockItemId: expected.poItem.stockItemId,
            adminConfirmedQty,
            physicalReceivedQty,
            differenceQty: physicalReceivedQty - adminConfirmedQty
          });

          expected.godownEntry.receivedQty = Number(
            physicalReceivedQty.toFixed(3)
          );
          // Add only actual physical stock.
          if (physicalReceivedQty > 0) {
            await GodownStock.findOneAndUpdate(
              {
                godownId: userGodownId,
                stockItemId: expected.poItem.stockItemId
              },
              {
                $inc: {
                  qtyBaseUnit: physicalReceivedQty
                },
                $setOnInsert: {
                  thresholdBaseUnit: 0
                }
              },
              {
                upsert: true,
                new: true,
                session
              }
            );
          }

          // Update original requests only for user-request allocations.
          if (expected.allocationSource === "user-request") {
            let remainingPhysicalQty = physicalReceivedQty;

            for (const requestAllocation of (
              expected.godownEntry.requestAllocations || []
            )) {
              if (remainingPhysicalQty <= 0.000001) break;

              const allocatedQty = Number(
                requestAllocation.qty || 0
              );

              const alreadyReceived = Number(
                requestAllocation.receivedQty || 0
              );

              const allocationRemaining = Math.max(
                0,
                allocatedQty - alreadyReceived
              );

              if (allocationRemaining <= 0.000001) continue;

              const qtyToAttribute = Math.min(
                remainingPhysicalQty,
                allocationRemaining
              );

              const originalRequest = await IndentRequest.findById(
                requestAllocation.requestId
              ).session(session);

              if (!originalRequest) {
                throw new Error(
                  `Original request ${requestAllocation.requestId} was not found.`
                );
              }

              if (
                String(originalRequest.godownId) !==
                String(userGodownId)
              ) {
                throw new Error(
                  "Request allocation godown does not match the receiving godown."
                );
              }

              const matchingRequestItems =
                originalRequest.items.filter(
                  (requestItem) =>
                    String(requestItem.stockItemId) ===
                    expected.stockItemId
                );

              if (!matchingRequestItems.length) {
                throw new Error(
                  "The product linked to the original request was not found."
                );
              }

              let requestQtyRemaining = qtyToAttribute;

              for (const requestItem of matchingRequestItems) {
                if (requestQtyRemaining <= 0.000001) break;

                const convertedQty = Number(
                  requestItem.convertedQty || 0
                );

                const requestReceivedQty = Number(
                  requestItem.receivedQty || 0
                );

                const requestRemaining = Math.max(
                  0,
                  convertedQty - requestReceivedQty
                );

                if (requestRemaining <= 0.000001) continue;

                const take = Math.min(
                  requestRemaining,
                  requestQtyRemaining
                );

                requestItem.receivedQty =
                  requestReceivedQty + take;

                requestQtyRemaining -= take;
              }

              if (requestQtyRemaining > 0.000001) {
                throw new Error(
                  "Received quantity exceeds the converted quantity of the original request."
                );
              }

              requestAllocation.receivedQty =
                alreadyReceived + qtyToAttribute;

              await originalRequest.save({ session });

              remainingPhysicalQty -= qtyToAttribute;
            }

           // Any remaining physical quantity is surplus stock.
// It has already been added to GodownStock above.
// Do not attribute surplus to the original user request.
          }

          // Admin-created allocations intentionally do not update requests.
        }

        // Recalculate PO product-level received quantities.
        for (const poItem of purchaseOrder.items) {
          poItem.receivedQty =
            poItem.godownQuantities.reduce(
              (sum, entry) =>
                sum + Number(entry.receivedQty || 0),
              0
            );
        }

        // Recalculate Indent product-level received quantities.
        for (const indentItem of indent.items) {
          const matchingPOItem = purchaseOrder.items.find(
            (poItem) =>
              String(poItem.stockItemId) ===
              String(indentItem.stockItemId)
          );

          if (matchingPOItem) {
            indentItem.receivedQty =
              matchingPOItem.godownQuantities.reduce(
                (sum, entry) =>
                  sum + Number(entry.receivedQty || 0),
                0
              );
          }
        }

        // Append newly received items to the existing receipt for this PO + godown (or create it if first batch).
        submittedReceipt = await GodownReceipt.findOneAndUpdate(
          {
            purchaseOrderId: purchaseOrder._id,
            godownId: userGodownId
          },
          {
            $setOnInsert: {
              indentId: indent._id,
              purchaseOrderId: purchaseOrder._id,
              godownId: userGodownId,
              status: "submitted"
            },
            $set: {
              receivedBy: userId,
              ...(remarks ? { remarks } : {})
            },
            $push: {
              items: { $each: receiptItems }
            }
          },
          {
            upsert: true,
            new: true,
            session
          }
        );

      // Mark PO and Indent as received once every allocated item across every godown is finalized.
        let hasPositiveAllocations = false;
        let allItemsFinalized = true;

        for (const poItem of purchaseOrder.items) {
          for (const allocation of poItem.godownQuantities || []) {
            const approved = Number(allocation.approvedQty || 0);
            if (approved <= 0) continue;

            hasPositiveAllocations = true;
            const received = Number(allocation.receivedQty || 0);
            if (received <= 0) {
              allItemsFinalized = false;
            }
          }
        }

        if (hasPositiveAllocations && allItemsFinalized) {
          purchaseOrder.status = "received";
          indent.status = "stock_received";
        }
        await purchaseOrder.save({ session });
        await indent.save({ session });
      });

      return res.status(201).json({
        success: true,
        message: "Physical stock receipt submitted successfully.",
        receipt: submittedReceipt
      });

    } catch (error) {
      console.error("Godown physical receipt error:", error);

      return res.status(400).json({
        success: false,
        message:
          error.message ||
          "Physical receipt submission failed."
      });

    } finally {
      await session.endSession();
    }
  }
);



// ADMIN: View all godown physical receipt submissions
procurementRoutes.get("/godown-receipts", adminOnly, async (_req, res) => {
  try {
    const receipts = await GodownReceipt.find()
      .populate("purchaseOrderId")
      .populate("indentId", "indentNo")
      .populate("godownId")
      .populate("receivedBy", "name email")
      .populate("items.stockItemId", "name itemName")
      .sort({ createdAt: -1 });

    res.json(receipts);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch godown receipts",
      error: error.message,
    });
  }
});




procurementRoutes.get("/purchase-orders", adminOnly, async (_req, res) => {
  try {
    const orders = await PurchaseOrder.find()
      .populate({
        path: "indentId",
        select: "indentNo createdAt sourceRequestIds",
      })
      .populate({
        path: "supplierId",
        select: "name mobile email gstNumber",
      })
      .populate({
        path: "items.supplierId",
        select: "name mobile email gstNumber",
      })
      .populate({ path: "generatedBills.items.stockItemId", select: "name unit unitId" })
      .populate({ path: "generatedBills.items.supplierId", select: "name" })
      .sort({ updatedAt: -1 });

    const poIds = orders.map((po) => po._id);

    const payments = await SupplierPayment.find({
      purchaseOrderId: { $in: poIds },
    })
      .populate("supplierId", "name")
      .sort({ paidAt: 1 });

    const paymentsByPO = {};

    payments.forEach((payment) => {
      const key = String(payment.purchaseOrderId);

      if (!paymentsByPO[key]) {
        paymentsByPO[key] = [];
      }

      paymentsByPO[key].push(payment);
    });

    const result = orders.map((po) => {
      const poPayments = paymentsByPO[String(po._id)] || [];

      const supplierMap = new Map();

      // Group Purchase Order products by supplier.
      (po.items || []).forEach((item) => {
        const supplier =
          item.supplierId || po.supplierId || null;

        const supplierId = String(
          supplier?._id || supplier || ""
        );

        if (!supplierId) return;

        if (!supplierMap.has(supplierId)) {
          supplierMap.set(supplierId, {
            supplierId,
            supplierName: supplier?.name || "Supplier",
            poAmount: 0,
            paidAmount: 0,
            balanceAmount: 0,
          });
        }

        const summary = supplierMap.get(supplierId);

        summary.poAmount += Number(
          item.amount ||
          Number(item.orderedQty || 0) *
          Number(item.unitPrice || 0)
        );
      });

      // Add payments belonging to this PO and supplier.
      poPayments.forEach((payment) => {
        const supplierId = String(
          payment.supplierId?._id ||
          payment.supplierId ||
          ""
        );

        const summary = supplierMap.get(supplierId);

        if (summary) {
          summary.paidAmount += Number(payment.amount || 0);
        }
      });

      const supplierPaymentSummary = Array.from(
        supplierMap.values()
      ).map((summary) => ({
        ...summary,
        balanceAmount: Math.max(
          0,
          summary.poAmount - summary.paidAmount
        ),
      }));

      const paidAmount = poPayments.reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );

      const totalAmount = Number(po.totalAmount || 0);

      return {
        ...po.toObject(),
        payments: poPayments,
        paidAmount,
        balanceAmount: Math.max(
          0,
          totalAmount - paidAmount
        ),
        supplierPaymentSummary,
      };
    });

    res.json(result);
  } catch (error) {
    console.error("Purchase Orders fetch error:", error);

    res.status(500).json({
      message: "Fetch failed",
      error: error.message,
    });
  }
});




// In routes/procurementRoutes.js -> POST /purchase-orders
procurementRoutes.post("/purchase-orders", adminOnly, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let createdPO = null;

    await session.withTransaction(async () => {
      const { indentId, poNumber = "", invoiceNumber = "", supplierId = null, items = [] } = req.body;

      if (!indentId) {
        throw new Error("Indent ID is required.");
      }

      const indent = await Indent.findById(indentId).session(session);
      if (!indent) throw new Error("Indent not found.");
      if (indent.status !== "purchased") {
        throw new Error("Please mark the indent as purchased first.");
      }

      const existingPO = await PurchaseOrder.findOne({ indentId }).session(session);
      if (existingPO) {
        throw new Error("A Purchase Order already exists for this indent.");
      }

      const poItems = indent.items
        .filter((indentItem) => Number(indentItem.orderedQty || 0) > 0)
        .map((indentItem) => {
          const priceItem = items.find(
            (item) => item.stockItemId?.toString() === indentItem.stockItemId.toString()
          );

          if (!priceItem || priceItem.unitPrice === undefined || priceItem.unitPrice === null || priceItem.unitPrice === "") {
            throw new Error(`Unit price is missing for product: ${indentItem.stockItemId}`);
          }

          const unitPrice = Number(priceItem.unitPrice);
          if (!Number.isFinite(unitPrice) || unitPrice < 0) {
            throw new Error("Invalid unit price.");
          }

          const isUserRequestIndent =
            Array.isArray(indent.sourceRequestIds) &&
            indent.sourceRequestIds.length > 0;

          const godownQuantities = indentItem.godownQuantities
            .filter((entry) => Number(entry.approvedQty || 0) > 0)
            .map((entry) => {
              const entrySource =
                entry.source ||
                (entry.requestAllocations?.length > 0 || isUserRequestIndent
                  ? "user-request"
                  : "admin-created");

              return {
                godownId: entry.godownId,
                approvedQty: Number(entry.approvedQty),
                source: entrySource,
                requestAllocations: entry.requestAllocations || [],
                ...(entrySource === "user-request"
                  ? {
                      adminConfirmedQty: Number(entry.approvedQty),
                      adminConfirmedAt: new Date(),
                      adminConfirmedBy: req.user.sub
                    }
                  : {}),
                receivedQty: 0
              };
            });

          const orderedQty = godownQuantities.reduce((sum, entry) => sum + entry.approvedQty, 0);
          if (orderedQty <= 0) return null;

          return {
            stockItemId: indentItem.stockItemId,
            supplierId: priceItem.supplierId || supplierId || null,
            orderedQty,
            qtyBaseUnit: orderedQty,
            receivedQty: 0,
            unitPrice,
            amount: orderedQty * unitPrice,
            godownQuantities
          };
        })
        .filter(Boolean);

      if (!poItems.length) {
        throw new Error("No products with positive approved quantities found.");
      }

      const totalAmount = poItems.reduce((sum, item) => sum + item.amount, 0);

      // Save invoiceNumber and supplierId
      const po = await PurchaseOrder.create(
        [
          {
            indentId,
            poNumber: String(poNumber || invoiceNumber).trim(),
            invoiceNumber: String(poNumber || invoiceNumber).trim(),
            generatedBills: [],
            supplierId: supplierId || null,
            items: poItems,
            totalAmount,
            receivedAt: req.body.receivedAt || new Date(),
            status: "pending"
          }
        ],
        { session }
      );

      createdPO = po[0];
    });

    res.status(201).json({
      message: "Purchase Order created successfully.",
      purchaseOrder: createdPO
    });
  } catch (error) {
    res.status(400).json({
      message: "PO Creation failed.",
      error: error.message
    });
  } finally {
    await session.endSession();
  }
});


// Generate a vendor bill for selected PO products. Products can be billed in later batches.
procurementRoutes.post("/purchase-orders/:id/generate-bill", adminOnly, async (req, res) => {
  try {
    const { billNumber, stockItemIds } = req.body;
    const normalizedBillNumber = String(billNumber || "").trim();
    if (!normalizedBillNumber) return res.status(400).json({ message: "Bill number is required." });
    if (!Array.isArray(stockItemIds) || !stockItemIds.length) {
      return res.status(400).json({ message: "Select at least one stock item to generate the bill." });
    }
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: "Purchase Order not found." });

    const selected = new Set(stockItemIds.map(String));
    if (selected.size !== stockItemIds.length) return res.status(400).json({ message: "Duplicate stock items selected." });
    const alreadyBilled = new Set((po.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId))));
    const billItems = [];
    const selectedSupplierIds = new Set();
    for (const id of selected) {
      if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid stock item selected." });
      if (alreadyBilled.has(id)) return res.status(400).json({ message: "One or more selected stock items already have a generated bill." });
      const item = po.items.find(row => String(row.stockItemId) === id);
      if (!item) return res.status(400).json({ message: "Selected stock item does not belong to this Purchase Order." });
      const itemSupplierId = String(item.supplierId?._id || item.supplierId || po.supplierId?._id || po.supplierId || "unassigned");
      selectedSupplierIds.add(itemSupplierId);
      const qty = Number(item.orderedQty || 0);
      const unitPrice = Number(item.unitPrice || 0);
      billItems.push({ stockItemId: item.stockItemId, supplierId: item.supplierId || po.supplierId || null, orderedQty: qty, unitPrice, amount: Number(item.amount || qty * unitPrice) });
    }
    if (selectedSupplierIds.size > 1) {
      return res.status(400).json({ message: "Generate one vendor bill at a time. Selected stock items must belong to the same supplier." });
    }
    po.generatedBills.push({ billNumber: normalizedBillNumber, generatedAt: new Date(), items: billItems });
    await po.save();
    return res.status(201).json({ success: true, message: "Bill generated successfully.", purchaseOrder: po });
  } catch (error) {
    console.error("Bill generation error:", error);
    return res.status(500).json({ message: "Bill generation failed.", error: error.message });
  }
});

// PATCH /api/procurement/purchase-orders/:id
procurementRoutes.patch("/purchase-orders/:id", adminOnly, async (req, res) => {
  try {
    const { poNumber, invoiceNumber, items = [] } = req.body;

    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) {
      return res.status(404).json({ message: "Purchase Order not found." });
    }

    const requestedPoNumber = poNumber !== undefined ? poNumber : invoiceNumber;
    if (requestedPoNumber !== undefined) {
      const trimmedPoNumber = String(requestedPoNumber).trim();
      if (!trimmedPoNumber) {
        return res.status(400).json({ message: "PO number cannot be empty." });
      }
      po.poNumber = trimmedPoNumber;
      po.invoiceNumber = trimmedPoNumber; // legacy compatibility
    }

    if (Array.isArray(items) && items.length > 0) {
      const priceMap = new Map(
        items.map((it) => [
          String(it.stockItemId?._id || it.stockItemId),
          Number(it.unitPrice),
        ])
      );

      for (const poItem of po.items) {
        const id = String(poItem.stockItemId?._id || poItem.stockItemId);
        if (priceMap.has(id)) {
          const newPrice = priceMap.get(id);
          if (!Number.isFinite(newPrice) || newPrice < 0) {
            return res.status(400).json({ message: "Invalid unit price." });
          }

          const qty = (poItem.godownQuantities || []).length > 0
            ? poItem.godownQuantities.reduce((sum, g) => sum + Number(g.approvedQty || 0), 0)
            : Number(poItem.orderedQty || 0);

          poItem.unitPrice = newPrice;
          poItem.amount = qty * newPrice;
        }
      }

      const newTotalAmount = po.items.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      );

      // Guardrail: Ensure new total isn't lower than already recorded payments
      const payments = await SupplierPayment.find({ purchaseOrderId: po._id });
      const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      if (newTotalAmount + 0.001 < totalPaid) {
        return res.status(400).json({
          message: `New PO total (₹${newTotalAmount.toLocaleString("en-IN")}) cannot be less than already paid amount (₹${totalPaid.toLocaleString("en-IN")}).`,
        });
      }

      po.totalAmount = newTotalAmount;
    }

    await po.save();

    return res.json({
      message: "Purchase Order updated successfully.",
      purchaseOrder: po,
    });
  } catch (error) {
    console.error("PO Update Error:", error);
    return res.status(500).json({
      message: "Failed to update Purchase Order.",
      error: error.message,
    });
  }
});




// --- DISTRIBUTION & STOCK ROUTES ---


procurementRoutes.post("/distributions", adminOnly, async (req, res) => {
  const session = await mongoose.startSession();

  const {
    purchaseOrderId,
    leftoverSourceId,
    allocations = [],
    leftovers = []
  } = req.body;

  const cleanPOId =
    purchaseOrderId && purchaseOrderId !== ""
      ? purchaseOrderId
      : null;

  const cleanLeftoverId =
    leftoverSourceId && leftoverSourceId !== ""
      ? leftoverSourceId
      : null;

  try {
    let createdDistribution = null;

    await session.withTransaction(async () => {
        if (cleanPOId) {
  throw new Error(
    "Purchase Orders must use Receive Stock. Stock Distribution is only for leftover redistribution."
  );
}
      let purchaseOrder = null;

      // 1. Validate Purchase Order distribution.
      if (cleanPOId) {
        if (!mongoose.isValidObjectId(cleanPOId)) {
          throw new Error("Invalid Purchase Order ID.");
        }

        purchaseOrder = await PurchaseOrder.findById(
          cleanPOId
        ).session(session);

        if (!purchaseOrder) {
          throw new Error("Purchase Order not found.");
        }

        if (purchaseOrder.status === "distributed") {
          throw new Error(
            "This Purchase Order has already been distributed."
          );
        }

        const indent = await Indent.findById(
          purchaseOrder.indentId
        ).session(session);

        if (!indent) {
          throw new Error("Related indent not found.");
        }

        // Keep Godown User requests on their existing
        // physical receipt workflow.
        if (indent.sourceRequestIds?.length > 0) {
          throw new Error(
            "This Purchase Order must use the godown physical receipt workflow."
          );
        }

        if (!Array.isArray(allocations) || allocations.length === 0) {
          throw new Error("Please provide stock allocations.");
        }

        // 2. Validate every allocation.
        const allocationTotals = new Map();

        for (const allocation of allocations) {
          const {
            stockItemId,
            godownId,
            qtyBaseUnit
          } = allocation;

          const qty = Number(qtyBaseUnit);

          if (
            !mongoose.isValidObjectId(stockItemId) ||
            !mongoose.isValidObjectId(godownId) ||
            !Number.isFinite(qty) ||
            qty <= 0
          ) {
            throw new Error("Invalid product, godown, or quantity.");
          }

          const poItem = purchaseOrder.items.find(
            item =>
              String(item.stockItemId) === String(stockItemId)
          );

          if (!poItem) {
            throw new Error(
              "An allocated product does not belong to this Purchase Order."
            );
          }

          const godownEntry = poItem.godownQuantities.find(
            entry =>
              String(entry.godownId) === String(godownId)
          );

          if (!godownEntry) {
            throw new Error(
              "This product is not approved for the selected godown."
            );
          }

          const key = `${stockItemId}_${godownId}`;

          allocationTotals.set(
            key,
            (allocationTotals.get(key) || 0) + qty
          );
        }

        // 3. Ensure each godown receives exactly its
        // approved quantity for each product.
        for (const poItem of purchaseOrder.items) {
          for (const godownEntry of poItem.godownQuantities) {
            const key =
              `${poItem.stockItemId}_${godownEntry.godownId}`;

            const allocatedQty = allocationTotals.get(key) || 0;
            const approvedQty = Number(
              godownEntry.approvedQty || 0
            );

            if (Math.abs(allocatedQty - approvedQty) > 0.0001) {
              throw new Error(
                `Distribution quantity does not match the approved quantity for product ${poItem.stockItemId} and godown ${godownEntry.godownId}. Approved: ${approvedQty}, allocated: ${allocatedQty}.`
              );
            }
          }
        }

        // 4. Atomically mark the PO as distributed.
        // This prevents a second request from distributing it again.
        const statusUpdate = await PurchaseOrder.updateOne(
          {
            _id: cleanPOId,
            status: { $ne: "distributed" }
          },
          {
            $set: { status: "distributed" }
          },
          { session }
        );

        if (statusUpdate.modifiedCount !== 1) {
          throw new Error(
            "This Purchase Order has already been distributed."
          );
        }
      }

      // 5. Save distribution history.
      const distributionDocs = await Distribution.create(
        [
          {
            purchaseOrderId: cleanPOId,
            leftoverSourceId: cleanLeftoverId,
            allocations,
            leftovers
          }
        ],
        { session }
      );

      createdDistribution = distributionDocs[0];

      // 6. Add allocated stock directly to each godown.
      for (const item of allocations) {
        await GodownStock.findOneAndUpdate(
          {
            godownId: item.godownId,
            stockItemId: item.stockItemId
          },
          {
            $inc: {
              qtyBaseUnit: Number(item.qtyBaseUnit)
            },
            $setOnInsert: {
              thresholdBaseUnit: 0
            }
          },
          {
            upsert: true,
            session
          }
        );
      }

      // 7. Preserve existing leftover handling.
      if (cleanLeftoverId) {
        await Distribution.findOneAndUpdate(
          { _id: cleanLeftoverId },
          {
            $set: {
              "leftovers.$[].qtyBaseUnit": 0
            }
          },
          { session }
        );
      }
    });

    // Send success only after the transaction commits.
    return res.status(201).json(createdDistribution);

  } catch (error) {
    console.error("Distribution error:", error);

    return res.status(400).json({
      message: "Distribution failed",
      error: error.message
    });

  } finally {
    await session.endSession();
  }
});

/**
 * @route   GET /api/procurement/godown-stocks
 * @desc    Get all stocks across all godowns.
 * CRITICAL UPDATE: Multi-level population for Stock Group.
 */
procurementRoutes.get("/godown-stocks", adminOnly, async (_req, res) => {
  try {
    const docs = await GodownStock.find()
      .populate({
        path: "stockItemId",
        populate: [
          { path: "unitId", select: "symbol" },
          { path: "stockGroupId", select: "name" } // Populating the Stock Group Name
        ]
      })
      .populate("godownId")
      .sort({ updatedAt: -1 });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: "Fetch stocks failed", error: error.message });
  }
});

/**
 * @route   GET /api/procurement/godown-stocks/:godownId
 * @desc    Get stock for a specific godown.
 * CRITICAL UPDATE: Multi-level population for Stock Group.
 */
procurementRoutes.get("/godown-stocks/:godownId", adminOnly, async (req, res) => {
  try {
    const docs = await GodownStock.find({ godownId: req.params.godownId })
      .populate({
        path: "stockItemId",
        populate: [
          { path: "unitId", select: "symbol" },
          { path: "stockGroupId", select: "name" } // Populating the Stock Group Name
        ]
      });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: "Fetch failed", error: error.message });
  }
});

// --- LOGS & ANALYTICS ---

procurementRoutes.get("/distributions/logs", adminOnly, async (_req, res) => {
  try {
    const logs = await Distribution.find()
      .populate({
        path: "purchaseOrderId",
        populate: { path: "indentId", select: "indentNo" }
      })
      .sort({ createdAt: -1 });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: "Fetch logs failed", error: error.message });
  }
});

procurementRoutes.get("/distributions/:id/details", adminOnly, async (req, res) => {
  try {
    const distribution = await Distribution.findById(req.params.id)
      .populate({ path: "allocations.stockItemId", select: "name" })
      .populate({ path: "allocations.godownId", select: "name" });

    if (!distribution) return res.status(404).json({ message: "Log not found" });

    const logs = distribution.allocations.map((item) => ({
      itemId: item.stockItemId?._id,
      itemName: item.stockItemId?.name || "Unknown Item",
      destination: item.godownId?.name || "Direct Delivery",
      quantity: item.qtyBaseUnit,
    }));

    res.json({ distributionId: distribution._id, logs });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch details", error: error.message });
  }
});

procurementRoutes.get("/distributions/leftovers", adminOnly, async (_req, res) => {
  try {
    const docs = await Distribution.find().sort({ createdAt: -1 });
    const leftovers = docs.flatMap((d) => 
      d.leftovers.map((l) => ({ ...l.toObject(), distributionId: d._id }))
    );
    res.json(leftovers.filter((l) => l.qtyBaseUnit > 0));
  } catch (error) {
    res.status(500).json({ message: "Fetch leftovers failed", error: error.message });
  }
});

// --- SETTINGS & DELETION ---

procurementRoutes.post("/godown-stocks/:id/threshold", adminOnly, async (req, res) => {
  try {
    const stock = await GodownStock.findByIdAndUpdate(
      req.params.id, 
      { thresholdBaseUnit: req.body.thresholdBaseUnit }, 
      { new: true }
    );
    res.json(stock);
  } catch (error) {
    res.status(500).json({ message: "Threshold update failed", error: error.message });
  }
});

procurementRoutes.delete("/godown-stocks/:id", adminOnly, async (req, res) => {
  console.log("DELETE route hit:", req.params.id);

  try {
    const deletedStock = await GodownStock.findByIdAndDelete(req.params.id);

    if (!deletedStock) {
      return res.status(404).json({ message: "Stock item not found" });
    }

    res.json({
      success: true,
      message: "Stock item removed"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: err.message
    });
  }
});





/**
 * @route   GET /api/procurement/purchase-orders/purchased-indents
 * @desc    Fetches all indents with a status of 'purchased'
 */
procurementRoutes.get(
  "/purchase-orders/purchased-indents",
  adminOnly,
  async (_req, res) => {
    try {
      const indents = await Indent.find({
        status: "purchased"
      })
        .populate({
          path: "items.godownQuantities.godownId",
          select: "name"
        })
        .populate({
          path: "items.stockItemId",
          select: "name"
        })
        .sort({ createdAt: -1 });

      res.json(indents);
    } catch (error) {
      res.status(500).json({
        message: "Fetch purchased indents failed",
        error: error.message
      });
    }
  }
);

// GET ACTIVE AND INACTIVE SUPPLIERS

// GET ALL ACTIVE AND INACTIVE SUPPLIERS
// GET ACTIVE AND INACTIVE SUPPLIERS
procurementRoutes.get("/suppliers", adminOnly, async (_req, res) => {
  try {
    const suppliers = await Supplier.find()
      .select(
        "name contactPerson mobile email address gstNumber openingBalance notes active"
      )
      .sort({ name: 1 });

    res.json(suppliers);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch suppliers",
      error: error.message
    });
  }
});


// CREATE SUPPLIER
procurementRoutes.post("/suppliers", adminOnly, async (req, res) => {
  try {
    const {
      name,
      contactPerson,
      mobile,
      email,
      address,
      gstNumber,
      openingBalance,
      notes
    } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Supplier name is required."
      });
    }
const balance = Number(openingBalance ?? 0);

if (!Number.isFinite(balance)) {
  return res.status(400).json({
    message: "Invalid opening balance."
  });
}
    const supplier = await Supplier.create({
      name: name.trim(),
      contactPerson: contactPerson || "",
      mobile: mobile || "",
      email: email || "",
      address: address || "",
      gstNumber: gstNumber || "",
      openingBalance: balance,
      notes: notes || "",
      active: true
    });

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully.",
      supplier
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to create supplier.",
      error: error.message
    });
  }
});


// UPDATE SUPPLIER
procurementRoutes.put("/suppliers/:id", adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid supplier ID."
      });
    }

    const allowedFields = [
      "name",
      "contactPerson",
      "mobile",
      "email",
      "address",
      "gstNumber",
      "openingBalance",
      "notes"
    ];

    const updates = {};

for (const field of allowedFields) {
  if (req.body[field] !== undefined) {
    updates[field] = req.body[field];
  }
}

// ADD THIS VALIDATION HERE
if (Object.keys(updates).length === 0) {
  return res.status(400).json({
    message: "No valid supplier details provided."
  });
}

    if (updates.name !== undefined) {
      if (!String(updates.name).trim()) {
        return res.status(400).json({
          message: "Supplier name is required."
        });
      }

      updates.name = String(updates.name).trim();
    }

    if (updates.openingBalance !== undefined) {
      updates.openingBalance = Number(updates.openingBalance);

      if (!Number.isFinite(updates.openingBalance)) {
        return res.status(400).json({
          message: "Invalid opening balance."
        });
      }
    }

    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return res.status(404).json({
        message: "Supplier not found."
      });
    }

    return res.json({
      success: true,
      message: "Supplier updated successfully.",
      supplier
    });

  } catch (error) {
    return res.status(500).json({
      message: "Failed to update supplier.",
      error: error.message
    });
  }
});


// ACTIVATE / DEACTIVATE SUPPLIER
procurementRoutes.patch(
  "/suppliers/:id/status",
  adminOnly,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid supplier ID."
        });
      }

      const { active } = req.body;

      if (typeof active !== "boolean") {
        return res.status(400).json({
          message: "Please provide a valid active status."
        });
      }

      const supplier = await Supplier.findByIdAndUpdate(
        req.params.id,
        { $set: { active } },
        { new: true, runValidators: true }
      );

      if (!supplier) {
        return res.status(404).json({
          message: "Supplier not found."
        });
      }

      return res.json({
        success: true,
        message: active
          ? "Supplier activated successfully."
          : "Supplier deactivated successfully.",
        supplier
      });

    } catch (error) {
      return res.status(500).json({
        message: "Failed to update supplier status.",
        error: error.message
      });
    }
  }
);


// ==========================================
// SUPPLIER LEDGER
// ==========================================

// GET SUPPLIER LEDGER
procurementRoutes.get(
  "/suppliers/:id/ledger",
  adminOnly,
  async (req, res) => {
    try {
      const supplierId = req.params.id;

      if (!mongoose.isValidObjectId(supplierId)) {
        return res.status(400).json({
          message: "Invalid supplier ID."
        });
      }

      const supplier = await Supplier.findById(supplierId).lean();

      if (!supplier) {
        return res.status(404).json({
          message: "Supplier not found."
        });
      }

      // Fetch purchase orders containing products assigned
      // to this supplier.
      const purchaseOrders = await PurchaseOrder.find({
        "items.supplierId": supplierId
      })
        .populate("indentId", "indentNo")
        .populate("items.stockItemId", "name itemName")
        .lean();
console.log("\n========== SUPPLIER LEDGER DEBUG ==========");
console.log("Supplier ID:", supplierId);
console.log("Matching Purchase Orders:", purchaseOrders.length);

for (const po of purchaseOrders) {
  console.log("\nPO:", po._id);
  console.log("Indent:", po.indentId?.indentNo);

  for (const item of po.items || []) {
    console.log({
      product: item.stockItemId?.name || item.stockItemId?.itemName,
      supplierId: String(item.supplierId || ""),
      unitPrice: item.unitPrice,
      godownQuantities: (item.godownQuantities || []).map(a => ({
        approvedQty: a.approvedQty,
        adminConfirmedQty: a.adminConfirmedQty,
        adminConfirmedAt: a.adminConfirmedAt
      }))
    });
  }
}

console.log("========== END DEBUG ==========\n");
     const purchaseEntries = [];

for (const po of purchaseOrders) {
  const products = [];

  for (const item of po.items || []) {
    // Only include products assigned to this supplier.
   const itemSupplierId = String(
  item.supplierId?._id || item.supplierId || ""
);

if (itemSupplierId !== String(supplierId)) {
  continue;
}

    const allocations = item.godownQuantities || [];

    // Use the ordered quantity, falling back to the approved godown quantities.
    const approvedQty = allocations.reduce(
      (sum, allocation) =>
        sum + Number(allocation.approvedQty || 0),
      0
    );

    const quantity =
      Number(item.orderedQty) > 0
        ? Number(item.orderedQty)
        : approvedQty;

    const unitPrice = Number(item.unitPrice || 0);
    const amount = quantity * unitPrice;

    if (quantity <= 0 || amount <= 0) {
      continue;
    }

    products.push({
      stockItemId: item.stockItemId?._id || item.stockItemId,
      productName:
        item.stockItemId?.name ||
        item.stockItemId?.itemName ||
        "Product",
      quantity,
      unitPrice,
      amount,
    });
  }

  // One purchase entry for this supplier per PO.
  if (products.length === 0) {
    continue;
  }

  const purchaseAmount = products.reduce(
    (sum, product) => sum + product.amount,
    0
  );

  purchaseEntries.push({
    type: "purchase",
    date: po.receivedAt || po.createdAt,
    purchaseOrderId: po._id,
    indentNo: po.invoiceNumber || po.indentId?.indentNo || "",
    description: "Purchase Order",
    products,
    debit: purchaseAmount,
    credit: 0,
  });
}
      // Fetch payments made to this supplier.
      const payments = await SupplierPayment.find({
        supplierId
      })
        .populate("purchaseOrderId", "createdAt")
        .sort({ paidAt: 1, createdAt: 1 })
        .lean();

      const paymentEntries = payments.map(payment => ({
        type: "payment",
        date: payment.paidAt || payment.createdAt,
        paymentId: payment._id,
        purchaseOrderId: payment.purchaseOrderId?._id || null,
        amount: Number(payment.amount || 0),
        method: payment.method,
        reference: payment.reference || "",
        debit: 0,
        credit: Number(payment.amount || 0),
        description: payment.notes || "Supplier payment"
      }));

      // Opening balance is the starting ledger entry.
      const openingBalance = Number(supplier.openingBalance || 0);

      const transactions = [
        ...purchaseEntries,
        ...paymentEntries
      ].sort(
        (a, b) =>
          new Date(a.date || 0).getTime() -
          new Date(b.date || 0).getTime()
      );

      let runningBalance = openingBalance;

      const ledger = [
        {
          type: "opening",
          date: supplier.createdAt,
          description: "Opening balance",
          debit: openingBalance > 0 ? openingBalance : 0,
          credit: openingBalance < 0 ? Math.abs(openingBalance) : 0,
          balance: openingBalance
        }
      ];

      for (const transaction of transactions) {
        runningBalance +=
          Number(transaction.debit || 0) -
          Number(transaction.credit || 0);

        ledger.push({
          ...transaction,
          balance: Number(runningBalance.toFixed(2))
        });
      }

      return res.json({
        success: true,
        supplier: {
          _id: supplier._id,
          name: supplier.name,
          mobile: supplier.mobile,
          email: supplier.email,
          openingBalance
        },
        summary: {
          openingBalance,
          totalPurchases: Number(
            purchaseEntries.reduce(
              (sum, entry) => sum + entry.debit,
              0
            ).toFixed(2)
          ),
          totalPayments: Number(
            paymentEntries.reduce(
              (sum, entry) => sum + entry.credit,
              0
            ).toFixed(2)
          ),
          outstandingBalance: Number(
            runningBalance.toFixed(2)
          )
        },
        ledger
      });

    } catch (error) {
      console.error("Supplier ledger error:", error);

      return res.status(500).json({
        message: "Failed to fetch supplier ledger.",
        error: error.message
      });
    }
  }
);


// ==========================================
// RECORD SUPPLIER PAYMENT
// ==========================================

procurementRoutes.post(
  "/suppliers/:id/payments",
  adminOnly,
  async (req, res) => {
    try {
      const supplierId = req.params.id;

      if (!mongoose.isValidObjectId(supplierId)) {
        return res.status(400).json({
          message: "Invalid supplier ID."
        });
      }

      const supplier = await Supplier.findById(supplierId);

      if (!supplier) {
        return res.status(404).json({
          message: "Supplier not found."
        });
      }

      const {
        amount,
        method = "UPI",
        reference = "",
        notes = "",
        paidAt,
        purchaseOrderId
      } = req.body;

      const paymentAmount = Number(amount);

      if (
        !Number.isFinite(paymentAmount) ||
        paymentAmount <= 0
      ) {
        return res.status(400).json({
          message: "Enter a valid payment amount greater than zero."
        });
      }

      const allowedMethods = [
        "Cash",
        "UPI",
        "Bank Transfer",
        "Cheque",
        "Other"
      ];

      if (!allowedMethods.includes(method)) {
        return res.status(400).json({
          message: "Invalid payment method."
        });
      }

      let paymentDate = new Date();

      if (paidAt !== undefined && paidAt !== "") {
        paymentDate = new Date(paidAt);

        if (Number.isNaN(paymentDate.getTime())) {
          return res.status(400).json({
            message: "Invalid payment date."
          });
        }
      }

      let linkedPurchaseOrderId = null;

      if (purchaseOrderId) {
        if (!mongoose.isValidObjectId(purchaseOrderId)) {
          return res.status(400).json({
            message: "Invalid Purchase Order ID."
          });
        }

        const purchaseOrder = await PurchaseOrder.findOne({
          _id: purchaseOrderId,
          "items.supplierId": supplierId
        });

        if (!purchaseOrder) {
          return res.status(400).json({
            message:
              "This Purchase Order does not contain products assigned to this supplier."
          });
        }
        // Calculate this supplier's total amount in this PO
const supplierPOAmount = purchaseOrder.items.reduce((total, item) => {
  const itemSupplierId = String(
    item.supplierId?._id || item.supplierId || ""
  );

  if (itemSupplierId !== String(supplierId)) {
    return total;
  }

  const itemAmount = Number(
    item.amount ||
    (Number(item.orderedQty || 0) * Number(item.unitPrice || 0))
  );

  return total + itemAmount;
}, 0);

// Find payments already made to this supplier for this PO
const existingPOPayments = await SupplierPayment.find({
  purchaseOrderId: purchaseOrder._id,
  supplierId,
});

const alreadyPaid = existingPOPayments.reduce(
  (total, payment) => total + Number(payment.amount || 0),
  0
);

const remainingBalance = supplierPOAmount - alreadyPaid;

if (paymentAmount > remainingBalance + 0.001) {
  return res.status(400).json({
    message: `Payment exceeds this supplier's PO balance. Remaining balance: ₹${Math.max(
      0,
      remainingBalance
    ).toFixed(2)}`,
  });
}

        linkedPurchaseOrderId = purchaseOrder._id;
      }

      const payment = await SupplierPayment.create({
        supplierId,
        purchaseOrderId: linkedPurchaseOrderId,
        amount: paymentAmount,
        paidAt: paymentDate,
        method,
        reference: String(reference || "").trim(),
        notes: String(notes || "").trim()
      });

      return res.status(201).json({
        success: true,
        message: "Supplier payment recorded successfully.",
        payment
      });

    } catch (error) {
      console.error("Supplier payment error:", error);

      return res.status(500).json({
        message: "Failed to record supplier payment.",
        error: error.message
      });
    }
  }
);




 