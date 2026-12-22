



import express from "express";
// import { IndentRequest, Indent } from "../models/FlowModels.js";
import { authorize } from "../middleware/auth.js";
import { IndentRequest, Indent, GodownStock,PurchaseOrder } from "../models/FlowModels.js";

const router = express.Router();


// ===============================
// USER → CREATE INDENT REQUEST
// ===============================
router.post("/", authorize(["user"]), async (req, res) => {
  try {
    // ✅ FORCE CORRECT FIELD

    const { items, note, targetDate } = req.body;
    const formattedItems = items.map(it => ({
  stockItemId: it.stockItemId,
  qtyBaseUnit: Number(it.qtyBaseUnit || it.qty || 0) // 🔥 fix here
}));

       const data = await IndentRequest.create({
      userId: req.user.sub,
      godownId: req.user.godownId,
      items: formattedItems,
      note,
      targetDate
    });

    return res.status(201).json(data);

  } catch (err) {
    console.error("❌ Indent Create Error:", err);
    return res.status(500).json({
      message: "Indent request failed",
      error: err.message
    });
  }
});


// ===============================
// USER → GET MY INDENT REQUESTS
// ===============================
router.get("/me", authorize(["user"]), async (req, res) => {
  try {
    const godownId = req.user.godownId;

    const requests = await IndentRequest.find({
      userId: req.user.sub,
      godownId
    })
      .populate({
        path: "items.stockItemId",
        select: "name unitId",
        populate: {
          path: "unitId",
          select: "symbol"
        }
      })
      .sort({ createdAt: -1 });

    if (!requests.length) {
      return res.json([]);
    }

    const requestIds = requests.map(request => request._id);

    // Find indents created from these user requests.
    const linkedIndents = await Indent.find({
      sourceRequestIds: { $in: requestIds }
    }).select("_id");

    const indentIds = linkedIndents.map(indent => indent._id);

    // Get purchase orders allocated to this user's godown.
    const purchaseOrders = indentIds.length
      ? await PurchaseOrder.find({
          indentId: { $in: indentIds },
          "items.godownQuantities.godownId": godownId
        })
          .select("indentId items.stockItemId items.godownQuantities")
          .lean()
      : [];

    // Sum actual received quantities against each original request item.
    const receivedByRequestItem = new Map();

    for (const po of purchaseOrders) {
      for (const poItem of po.items || []) {
        const stockItemId = String(
          poItem.stockItemId?._id || poItem.stockItemId
        );

        for (const allocation of poItem.godownQuantities || []) {
          const allocationGodownId = String(
            allocation.godownId?._id || allocation.godownId
          );

          if (allocationGodownId !== String(godownId)) continue;

          for (const link of allocation.requestAllocations || []) {
            const requestId = String(
              link.requestId?._id || link.requestId
            );

            if (!requestIds.some(id => String(id) === requestId)) {
              continue;
            }

            const key = `${requestId}_${stockItemId}`;
            const previous = receivedByRequestItem.get(key) || 0;

            receivedByRequestItem.set(
              key,
              previous + Number(link.receivedQty || 0)
            );
          }
        }
      }
    }

    const result = requests.map(request => {
      const requestObject = request.toObject();

      requestObject.items = (requestObject.items || []).map(item => {
        const requestId = String(request._id);
        const stockItemId = String(
          item.stockItemId?._id || item.stockItemId
        );
        const key = `${requestId}_${stockItemId}`;

        return {
          ...item,
          historyReceivedQty: receivedByRequestItem.has(key)
            ? receivedByRequestItem.get(key)
            : Number(item.receivedQty || 0)
        };
      });

      return requestObject;
    });

    return res.json(result);

  } catch (error) {
    console.error("Fetch user indent history error:", error);

    return res.status(500).json({
      message: "Failed to fetch indent history.",
      error: error.message
    });
  }
});


// ===============================
// ADMIN → GET ALL REQUESTS
// ===============================
router.get("/", authorize(["admin"]), async (req, res) => {
  try {
    // const data = await IndentRequest.find({
    //   status: { $ne: "converted" }
    // })
    const data = await IndentRequest.find()
      .populate("userId", "name")
      .populate("godownId", "name")
      .populate({
        path: "items.stockItemId",
        select: "name unitId stockGroupId",
        populate: {
          path: "unitId",
          select: "symbol" // ✅ FIX HERE ALSO
        }
      })
      .sort({ createdAt: -1 });

    res.json(data);

  } catch (err) {
    console.error("❌ Fetch All Indents Error:", err);
    res.status(500).json({ message: "Failed to fetch requests" });
  }
});


router.patch("/:id/confirm", authorize(["admin"]), async (req, res) => {
  try {
    const indent = await IndentRequest.findById(req.params.id);

    if (!indent) {
      return res.status(404).json({
        message: "Indent request not found"
      });
    }

    if (indent.status !== "pending") {
      return res.status(400).json({
        message: "This request has already been processed"
      });
    }

    const approvedItems = req.body.items || [];

    // Create a map of admin-approved products
    const approvedMap = new Map(
      approvedItems.map(item => [
        String(item.stockItemId),
        Number(item.qtyBaseUnit || 0)
      ])
    );

    // Update each requested product
    indent.items = indent.items.map(item => {
      const id = String(item.stockItemId);

      const isApproved = approvedMap.has(id);

      const approvedQty = isApproved
        ? approvedMap.get(id)
        : 0;

      return {
        ...item.toObject(),

        status: isApproved ? "approved" : "rejected",

        approvedQty,

        receivedQty: 0
      };
    });

    indent.status = "confirmed";
    indent.confirmedAt = new Date();
    indent.confirmedBy = req.user.sub;

    await indent.save();

    res.json({
      success: true,
      message: "Indent request confirmed successfully",
      indent
    });

  } catch (err) {
    console.error("CONFIRM INDENT ERROR:", err);

    res.status(500).json({
      message: "Confirmation failed",
      error: err.message
    });
  }
});
router.patch(
  "/:id/select-item",
  authorize(["admin"]),
  async (req, res) => {
    try {
      const { stockItemId } = req.body;

      const indent = await IndentRequest.findById(req.params.id);

      if (!indent) {
        return res.status(404).json({
          message: "Indent not found"
        });
      }

      const item = indent.items.find(
        i =>
          i.stockItemId.toString() ===
          stockItemId.toString()
      );

      if (!item) {
        return res.status(404).json({
          message: "Item not found"
        });
      }

     item.status = "approved";
item.receivedQty = 0;

// If indent was already completed,
// reopen it for receiving
if (
  indent.status === "received" ||
  indent.status === "partially_received"
) {
  indent.status = "confirmed";
}

await indent.save();

      res.json({
        success: true,
        item
      });

    } catch (err) {
      res.status(500).json({
        error: err.message
      });
    }
  }
);


// ===============================
// USER → RECEIVE STOCK (FIXED)
// ===============================
router.post("/:id/receive", authorize(["user", "admin"]), async (req, res) => {
  try {
    const { items } = req.body;

    // FIX: Change 'Indent' to 'IndentRequest'
const indent = await IndentRequest.findById(req.params.id);

if (!indent) {
  return res.status(404).json({
    message: "Indent Request not found in database"
  });
}



const approvedItems = indent.items.filter(
  i => i.status === "approved"
);
let allReceived = true;

if (!approvedItems.length) {
  return res.status(400).json({
    error: "No approved items available for receiving"
  });
}

    for (let rec of items) {
  const item = indent.items.find(
    i => i.stockItemId.toString() === rec.stockItemId
  );

  // ❌ SKIP if item not found OR rejected
  if (!item || item.status !== "approved") continue;

const receiveQty = Number(rec.receivedQty || 0);

const finalReceiveQty = Number(receiveQty || 0);

if (finalReceiveQty <= 0) {
  continue;
}


const approvedItems = indent.items.filter(
  i => i.status === "approved"
);

if (!approvedItems.length) {
  return res.status(400).json({
    error: "No approved items available for receiving"
  });
}

if (!Array.isArray(items)) {
  return res.status(400).json({
    error: "Invalid receiving items"
  });
}

for (const rec of items) {
  const item = indent.items.find(
    i =>
      i.stockItemId.toString() ===
      String(rec.stockItemId)
  );

  // Skip products that are not approved
  if (!item || item.status !== "approved") continue;

  const finalReceiveQty = Number(rec.receivedQty || 0);

  if (!Number.isFinite(finalReceiveQty) || finalReceiveQty < 0) {
    return res.status(400).json({
      error: "Invalid received quantity"
    });
  }

  if (finalReceiveQty === 0) continue;

  // Add received quantity
  item.receivedQty =
    Number(item.receivedQty || 0) + finalReceiveQty;

  // Any positive received quantity marks this product received
  item.status = "received";

  // Update godown stock
  await GodownStock.findOneAndUpdate(
    {
      stockItemId: rec.stockItemId,
      godownId: indent.godownId
    },
    {
      $inc: {
        qtyBaseUnit: finalReceiveQty
      }
    },
    {
      upsert: true,
      new: true
    }
  );
}

// Check whether every approved product has received something
const allReceived = approvedItems.every(
  item => Number(item.receivedQty || 0) > 0
);

const hasReceivedAnything = approvedItems.some(
  item => Number(item.receivedQty || 0) > 0
);

// Update overall indent status
indent.status = allReceived
  ? "received"
  : hasReceivedAnything
    ? "partially_received"
    : "confirmed";

await indent.save();

res.json({
  success: true,
  message: "Stock received successfully",
  indent
});


const targetQty = item.qtyBaseUnit || 0;

  if (item.receivedQty < targetQty) {
    allReceived = false;
  }

  // ✅ Update stock ONLY for approved items
  await GodownStock.findOneAndUpdate(
  {
    stockItemId: rec.stockItemId,
    godownId: indent.godownId
  },
  {
    $inc: { qtyBaseUnit: finalReceiveQty }
  },
  { upsert: true, new: true }
);
}

    // Update status
const hasReceivedAnything = approvedItems.some(
  item => Number(item.receivedQty || 0) > 0
);

indent.status = hasReceivedAnything
  ? "received"
  : "confirmed";

    await indent.save();
    res.json({ success: true, indent });

  } catch (err) {
    console.error("❌ RECEIVE ERROR:", err);
    res.status(500).json({
      message: "Receive failed",
      error: err.message
    });
  }
});


// ===============================
// USER → EDIT INDENT (BEFORE CONFIRM)
// ===============================

router.put("/:id", authorize(["user"]), async (req, res) => {
  try {
    const { items, note, targetDate } = req.body;

    if (!Array.isArray(items)) {
      return res.status(400).json({
        message: "Invalid indent items"
      });
    }

    // Find only the indent belonging to this user
    const indent = await IndentRequest.findOne({
      _id: req.params.id,
      userId: req.user.sub
    });

    if (!indent) {
      return res.status(404).json({
        message: "Indent not found"
      });
    }

    // Allow editing pending and partially converted requests.
// Fully converted requests remain closed.
if (!["pending", "partially_converted"].includes(indent.status)) {
  return res.status(400).json({
    message: "This request cannot be edited because it has been fully processed."
  });
}

    const existingMap = new Map(
      indent.items.map(item => [
        item.stockItemId.toString(),
        item
      ])
    );

    const submittedMap = new Map(
      items.map(item => [
        item.stockItemId.toString(),
        item
      ])
    );

    const updatedItems = [];

    // Process submitted products
    for (const [id, submittedItem] of submittedMap) {
      const oldItem = existingMap.get(id);

      if (oldItem) {
        const isProtected =
  Number(oldItem.convertedQty || 0) > 0 ||
  Number(oldItem.closedQty || 0) > 0 ||
  Number(oldItem.receivedQty || 0) > 0 ||
  oldItem.status === "converted";

        if (isProtected) {
          // Preserve converted/received item exactly
          updatedItems.push(oldItem.toObject());
        } else {
          const qty = Number(
            submittedItem.qtyBaseUnit ||
            submittedItem.qty ||
            0
          );

          if (qty > 0) {
            updatedItems.push({
              ...oldItem.toObject(),
              qtyBaseUnit: qty
            });
          }
        }

        existingMap.delete(id);
      } else {
        // Newly added product
        const qty = Number(
          submittedItem.qtyBaseUnit ||
          submittedItem.qty ||
          0
        );

        if (qty > 0) {
          updatedItems.push({
            stockItemId: id,
            qtyBaseUnit: qty,
            convertedQty: 0,
            approvedQty: 0,
            receivedQty: 0,
            status: "pending"
          });
        }
      }
    }

    // Preserve protected products even if frontend omits them
    for (const oldItem of existingMap.values()) {
      const isProtected =
  Number(oldItem.convertedQty || 0) > 0 ||
  Number(oldItem.closedQty || 0) > 0 ||
  Number(oldItem.receivedQty || 0) > 0 ||
  oldItem.status === "converted";

      if (isProtected) {
        updatedItems.push(oldItem.toObject());
      }
    }

    indent.items = updatedItems;
    indent.note = note;
    indent.targetDate = targetDate;

    await indent.save();

    res.json({
      success: true,
      message: "Indent updated successfully",
      data: indent
    });

  } catch (err) {
    console.error("❌ UPDATE INDENT ERROR:", err);

    res.status(500).json({
      message: "Update failed",
      error: err.message
    });
  }
});



router.delete(
  "/:id",
  authorize(["user"]),
  async (req, res) => {
    try {
      const indent = await IndentRequest.findById(req.params.id);

      if (!indent) {
        return res.status(404).json({
          error: "Indent not found"
        });
      }

      if (
        indent.status === "confirmed" ||
        indent.status === "received" ||
        indent.status === "partially_received"
      ) {
        return res.status(400).json({
          error: "Cannot delete confirmed indent"
        });
      }

      await IndentRequest.findByIdAndDelete(req.params.id);

      res.json({
        success: true
      });
    } catch (err) {
      res.status(500).json({
        error: err.message
      });
    }
  }
);


router.patch(
  "/:id/reject",
  authorize(["admin"]),
  async (req, res) => {
    try {
      const indent = await IndentRequest.findById(req.params.id);

      if (!indent) {
        return res.status(404).json({
          message: "Indent not found"
        });
      }

      indent.items = indent.items.map(item => ({
        ...item.toObject(),
        status: "rejected",
        receivedQty: 0
      }));

      indent.status = "rejected";

      await indent.save();

      res.json({
        success: true,
        indent
      });

    } catch (err) {
      res.status(500).json({
        error: err.message
      });
    }
  }
);




router.delete("/:id", authorize(["admin"]), async (req, res) => {
  try {
    await IndentRequest.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Request deleted"
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
});

export const indentRequestRoutes = router;







