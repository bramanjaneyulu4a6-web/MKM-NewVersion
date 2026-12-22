


import React, { useState, useEffect, useMemo, forwardRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from "../api";
import { toast } from 'react-hot-toast';
import { socket } from "../socket"; 
import InventoryCard from './InventoryCard';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import DailyUsageCard from "./DailyUsageCard";
import { UserTransferPage } from "./UserTransferPage";
// import { IncomingTransfers } from "./IncomingTransfers";

const CustomDateInput = forwardRef(({ value, onClick, placeholder }, ref) => (
  <button
    className="w-full bg-white border border-gray-200 px-4 py-3 rounded-xl text-xs font-bold text-gray-800 flex items-center justify-center gap-3 hover:border-blue-500 transition-all active:scale-[0.98] shadow-sm"
    onClick={onClick}
    ref={ref}
  >
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v12a2 2 0 002 2z" />
    </svg>
    <span className="text-center">{value || placeholder || "Select Date"}</span>
  </button>
));
const limitTo3Decimals = (value) => {
  if (value === "" || value === ".") return value;

  const num = Number(value);
  if (isNaN(num)) return "";

  return Number(num.toFixed(3));
};
const ClientStore = () => {
  const [userInfo, setUserInfo] = useState(null);
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]); 
  const [dailyUsageHistory, setDailyUsageHistory] = useState([]);
  const [requests, setRequests] = useState([]); 
  const [indents, setIndents] = useState([]);
  const [pendingReceipts, setPendingReceipts] = useState([]);
const [activePurchaseReceipt, setActivePurchaseReceipt] = useState(null);
const [physicalReceiveItems, setPhysicalReceiveItems] = useState({});
  const [loading, setLoading] = useState(true);
const [editIndentId, setEditIndentId] = useState(null);
const [editProtectedItems, setEditProtectedItems] = useState([]);
const [editLockedProductIds, setEditLockedProductIds] = useState([]);
//   const [editIndent, setEditIndent] = useState(null);
const [isPurchaseReceiptView, setIsPurchaseReceiptView] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedHistoryDate, setSelectedHistoryDate] = useState(""); 
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isActivityLogOpen, setIsActivityLogOpen] = useState(false);
  const [logTab, setLogTab] = useState("usage"); 
  const [showTransferHistory, setShowTransferHistory] = useState(false);
const [transferTab, setTransferTab] = useState("to");
const [showTransfer, setShowTransfer] = useState(false);

const [activeTransactionType, setActiveTransactionType] = useState("usage"); // usage | request | indent | transfer

const [requestType, setRequestType] = useState("stock_request");

const [mode, setMode] = useState("stock");

const [transferDestination, setTransferDestination] = useState("");
const [transferDate, setTransferDate] = useState(new Date());
const [godowns, setGodowns] = useState([]);
const [dailyItems, setDailyItems] = useState([]);
  const [requestReason, setRequestReason] = useState(""); 
  const [requestDate, setRequestDate] = useState(new Date());

  const [isReceiveView, setIsReceiveView] = useState(false);
  const [activeReceiveIndent, setActiveReceiveIndent] = useState(null);
  const [receiveItems, setReceiveItems] = useState({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  const navigate = useNavigate();

  const isSameDay = (dateString, filterDate) => {
    if (!filterDate) return true;
    return new Date(dateString).toISOString().split('T')[0] === filterDate;
  };
const fetchGodowns = async () => {
  try {
    const res = await api.get("/inventory/godowns");
    setGodowns(res.data || []);
  } catch (err) {
    console.log(err);
  }
};
  const fetchUserInfo = async () => {
    try {
      const res = await api.get("/auth/me");
      setUserInfo(res.data);
    } catch (err) { console.error("Failed to fetch user info"); }
  };

  const handleLogout = () => {
    localStorage.removeItem("token"); 
    socket.disconnect();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const fetchIndents = async () => {
    try {
      const res = await api.get("/indent-requests/me");
      setIndents(res.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) { setIndents([]); }
  };
const fetchPendingReceipts = async () => {
  try {
    const res = await api.get("/procurement/my-pending-receipts");
    setPendingReceipts(res.data || []);
  } catch (err) {
    console.error("Failed to fetch pending physical receipts:", err);
    setPendingReceipts([]);
  }
};
// Check whether this user's indent request is included
// in a Purchase Order confirmed by admin for this godown.
const getCurrentGodownId = () =>
  userInfo?.godown?._id ||
  userInfo?.godownId?._id ||
  userInfo?.godownId;

const hasGodownPendingReceipt = (purchaseOrder) => {
  if (!purchaseOrder || purchaseOrder.receiptSubmitted) return false;

  const godownId = getCurrentGodownId();
  if (!godownId) return false;

  return (purchaseOrder.items || []).some((item) => {
    if (item.itemFinalized) return false;
    return (item.godownQuantities || []).some((allocation) => {
      if (
        String(allocation.godownId?._id || allocation.godownId) !==
        String(godownId)
      ) {
        return false;
      }
      const approved = Number(allocation.approvedQty || 0);
      const received = Number(allocation.receivedQty || 0);
      return approved > 0 && received <= 0;
    });
  });
};
useEffect(() => {
  if (userInfo) {
    console.log("USER INFO:", userInfo);
    console.log("CURRENT GODOWN ID:", getCurrentGodownId());
    console.log("PENDING PURCHASE ORDERS:", pendingReceipts);
  }
}, [userInfo, pendingReceipts]);

// Show RECEIVE only when a Purchase Order exists
// for this user's indent and godown.
const hasPendingPhysicalReceipt = (indentRequest) => {
  return pendingReceipts.some((po) => {
    const sourceMatches = (po.indentId?.sourceRequestIds || []).some(
      (sourceId) =>
        String(sourceId?._id || sourceId) === String(indentRequest._id)
    );

    return sourceMatches && hasGodownPendingReceipt(po);
  });
};

const buildGodownReceiptItems = (purchaseOrder) => {
  const godownId = getCurrentGodownId();

  return (purchaseOrder.items || [])
    .map((item) => {
      const allocation = (item.godownQuantities || []).find(
        (entry) =>
          String(entry.godownId?._id || entry.godownId) ===
          String(godownId)
      );

      if (!allocation) return null;

      const approved = Number(allocation.approvedQty || 0);
      const received = Number(allocation.receivedQty || 0);

      if (approved <= 0) return null;

      const isFinalized = Boolean(item.itemFinalized) || received > 0;

      return {
        stockItemId: item.stockItemId,
        qtyBaseUnit: approved,
        receivedQty: received,
        isFinalized,
        status: isFinalized ? "received" : "approved"
      };
    })
    .filter(Boolean);
};
// Receive stock for a user-created indent.
const openSupplierConfirmedReceipt = (indentRequest) => {
  const godownId = getCurrentGodownId();

  if (!godownId) {
    toast.error("Your godown details are not available.");
    return;
  }

  const purchaseOrder = pendingReceipts.find((po) => {
    const sourceMatches = (po.indentId?.sourceRequestIds || []).some(
      (sourceId) =>
        String(sourceId?._id || sourceId) === String(indentRequest._id)
    );

    return sourceMatches && hasGodownPendingReceipt(po);
  });

  if (!purchaseOrder) {
    toast.error("Purchase Order is not yet available for receiving.");
    return;
  }

  const receiptItems = buildGodownReceiptItems(purchaseOrder);

  if (!receiptItems.length) {
    toast.error("No allocated products are available to receive.");
    return;
  }

  setActiveReceiveIndent({
    _id: indentRequest._id,
    purchaseOrderId: purchaseOrder._id,
    items: receiptItems
  });

  setReceiveItems({});
  setIsReceiveView(true);
};

// Receive stock for an admin-created indent.
const openAdminIndentReceipt = (purchaseOrder) => {
  if (!getCurrentGodownId()) {
    toast.error("Godown details are not available.");
    return;
  }

  if (!hasGodownPendingReceipt(purchaseOrder)) {
    toast.error("No pending Purchase Order is available for this godown.");
    return;
  }

  const receiptItems = buildGodownReceiptItems(purchaseOrder);

  if (!receiptItems.length) {
    toast.error("No allocated products are available to receive.");
    return;
  }

  setActiveReceiveIndent({
    _id: purchaseOrder.indentId?._id || purchaseOrder.indentId,
    purchaseOrderId: purchaseOrder._id,
    items: receiptItems
  });

  setReceiveItems({});
  setIsReceiveView(true);
};

const openPurchaseReceipt = (purchaseOrder) => {
  const initialValues = {};

  (purchaseOrder.items || []).forEach((item) => {
    const stockItemId = item.stockItemId?._id;
    if (stockItemId) {
      initialValues[stockItemId] = "";
    }
  });

  setPhysicalReceiveItems(initialValues);
  setActivePurchaseReceipt(purchaseOrder);
  setIsPurchaseReceiptView(true);
};

const submitPurchaseReceipt = async () => {
  if (!activePurchaseReceipt) return;

  const items = (activePurchaseReceipt.items || []).map((item) => {
    const stockItemId = item.stockItemId?._id;
    const value = physicalReceiveItems[stockItemId];

    if (
      value === "" ||
      value === undefined ||
      value === null ||
      !Number.isFinite(Number(value)) ||
      Number(value) <= 0
    ) {
      throw new Error(
        `Enter a valid physical received quantity for ${item.stockItemId?.name || "every product"}.`
      );
    }

    return {
      stockItemId,
      physicalReceivedQty: Number(value),
    };
  });

  try {
    await api.post(
      `/procurement/purchase-orders/${activePurchaseReceipt._id}/godown-receipt`,
      { items }
    );

    setIsPurchaseReceiptView(false);
    setActivePurchaseReceipt(null);
    setPhysicalReceiveItems({});

   await Promise.all([
  fetchPendingReceipts(),
  fetchIndents(),
  fetchItems(false)
]);

    // Use your existing toast notification function here if desired.
  } catch (err) {
    console.error("Physical receipt submission failed:", err);
    alert(
      err.response?.data?.message ||
      err.message ||
      "Failed to submit physical receipt."
    );
  }
};

  const fetchItems = async (isForIndent = false) => {
   
    try {
         const dailyRes = await api.get("/inventory/stock-items");

setDailyItems(
  dailyRes.data
    .filter(item => item.itemType === "daily_use")
    .map(item => ({
      stockItemId: item._id,
      stockRecordId: item._id,
      _id: item._id,
      name: item.name,
      unit: item.unitId?.symbol || "Nos",
      image: item.imageUrl || ""
    }))
);
      let res;
     if (isForIndent) {
 res = await api.get("/inventory/stock-items");

const formatted = res.data
  .filter(item => item.itemType !== "daily_use") // ✅ THIS IS THE FIX
  .map(item => ({
    stockRecordId: item._id,
    _id: item._id,
    name: item.name,
    unit: item.unitId?.symbol || "Units",
    currentQty: item.kitchenQty || 0,
    image: item.imageUrl || item.image || ""
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

setItems(formatted);
} else {
        res = await api.get('/my-kitchen-stock'); 
        const formattedItems = res.data
  .filter(item => item.itemType !== "daily_use")
  .map(item => ({
          stockRecordId: item.stockRecordId, 
          _id: item.stockItemId?._id || item.stockItemId,
          name: item.name || item.stockItemId?.name || "Unknown Item",
          currentQty: Number(item.currentQty) || 0, 
          unit: item.stockItemId?.unitId?.symbol || item.unit || "Units", 
          image: item.image || item.stockItemId?.imageUrl || ""
        })).sort((a, b) => a.name.localeCompare(b.name));
        setItems(formattedItems);
      }
    } catch (err) { toast.error("Failed to sync inventory"); }
  };




  const fetchMyOrders = async () => {
    try {
      const res = await api.get('/consumptions/me');
      setOrders(res.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) { console.error("Failed to fetch orders"); }
  };
  const fetchDailyUsage = async () => {
  try {
    const res = await api.get("/daily-usage/me");

    setDailyUsageHistory(
      res.data.sort(
        (a, b) =>
          new Date(b.createdAt) -
          new Date(a.createdAt)
      )
    );
  } catch (err) {
    console.log(err);
  }
};

  const fetchMyRequests = async () => {
    try {
      const res = await api.get('/requests');
      setRequests(res.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (err) { setRequests([]); }
  };

  useEffect(() => {
    console.log("editIndentId changed =>", editIndentId);
    const init = async () => {
      setLoading(true);
 await Promise.all([
  fetchUserInfo(),
  fetchItems(false),
  fetchMyOrders(),
  fetchMyRequests(),
  fetchIndents(),
  fetchDailyUsage(),
  fetchGodowns(),
  fetchPendingReceipts()
]);
      //   await Promise.all([fetchUserInfo(), fetchItems(false), fetchMyOrders(), fetchMyRequests(), fetchIndents()]);
      setLoading(false);
    };
    init();
  }, []);

  const filteredItems = useMemo(() => {
  const source = mode === "daily" ? dailyItems : items;

  return source.filter(item => {
    // Hide converted/received products only while editing an indent.
    if (
      activeTransactionType === "indent" &&
      editIndentId &&
      mode === "stock"
    ) {
      const productIds = [
        item._id,
        item.stockItemId,
        item.stockRecordId
      ]
        .filter(Boolean)
        .map(id => String(id?._id || id));

      const isLocked = productIds.some(id =>
        editLockedProductIds.includes(id)
      );

      if (isLocked) return false;
    }

    return item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
  });
}, [
  items,
  dailyItems,
  searchQuery,
  mode,
  activeTransactionType,
  editIndentId,
  editLockedProductIds
]);


const usageHistory = useMemo(() => {
  const consumptions = orders.map(order => ({
    ...order,
    type: "consumption",
    historyTime: order.createdAt
  }));

  const dailyUsage = dailyUsageHistory.map(row => ({
    ...row,
    type: "daily",
    historyTime: row.createdAt
  }));

  return [...consumptions, ...dailyUsage]
    .filter(row =>
      isSameDay(
        row.date || row.createdAt,
        selectedHistoryDate
      )
    )
    .sort(
      (a, b) =>
        new Date(b.historyTime) -
        new Date(a.historyTime)
    );
}, [orders, dailyUsageHistory, selectedHistoryDate]);

  const addToCart = (product, newQty) => {
      // Never allow an admin-converted/received product
  // to be added again while editing the same indent.
  if (
    activeTransactionType === "indent" &&
    editIndentId &&
    mode === "stock"
  ) {
    const productIds = [
      product._id,
      product.stockItemId,
      product.stockRecordId
    ]
      .filter(Boolean)
      .map(id => String(id?._id || id));

    const isLocked = productIds.some(id =>
      editLockedProductIds.includes(id)
    );

    if (isLocked) {
      toast.error("This product is already converted or received and cannot be added again.");
      return;
    }
  }
    // Prevent empty or partial decimal issues
    if (newQty === "" || newQty === ".") {
      updateCartState(product, newQty);
      return;
    }

    const parsedQty = limitTo3Decimals(newQty);

// Allow negative ONLY for request mode
if (parsedQty < 0 && activeTransactionType !== "request") return;

if (isNaN(parsedQty)) return;
    
    if (activeTransactionType === "usage") {
        if (parsedQty < 0) return; 
      const existingInCart = cart.find(i => i.stockRecordId === product.stockRecordId);
      const oldQty = existingInCart ? parseFloat(existingInCart.requestedQty) || 0 : 0;
      const diff = parsedQty - oldQty;
      const targetItem = items.find(i => i.stockRecordId === product.stockRecordId);
      
      if (diff > 0 && (!targetItem || targetItem.currentQty < diff)) return toast.error("Insufficient Kitchen Stock");
      
      setItems(prev => prev.map(item =>
        item.stockRecordId === product.stockRecordId 
        ? { ...item, currentQty: Math.round((item.currentQty - diff) * 100) / 100 } : item
      ));
    }
    updateCartState(product, parsedQty);
  };

  const updateCartState = (product, qty) => {
    setCart(prev => {
      const exists = prev.find(i => i.stockRecordId === product.stockRecordId);
      if (exists) {
       
        return prev.map(i => i.stockRecordId === product.stockRecordId ? { ...i, requestedQty: qty } : i);
      }
      return [...prev, { ...product, requestedQty: qty, unit: product.unit }];
    });
  };


  const handleDailyUsageAdd = (item, qty) => {
  setCart(prev => {
    const existing = prev.find(
      x => x.stockItemId === item.stockItemId
    );

    if (existing) {
  return prev.map(x =>
    x.stockItemId === item.stockItemId
      ? {
          ...x,
          qtyBaseUnit: qty,
          image: item.image || x.image
        }
      : x
  );
}

    return [
  ...prev,
  {
    stockItemId: item.stockItemId,
    qtyBaseUnit: qty,
    name: item.name,
    unit: item.unit,
    image: item.image || ""
  }
];
  });
};

  const handleSubmit = async () => {

  console.log("===== SUBMIT =====");
// DIRECT DAILY USAGE ONLY
if (
  mode === "daily" &&
  activeTransactionType === "usage"
) {
  try {
    await api.post("/daily-usage", {
      date: selectedDate,
      items: cart.map(item => ({
        stockItemId: item.stockItemId,
        qtyBaseUnit: Number(item.qtyBaseUnit)
      }))
    });

    toast.success("Daily Usage Saved!");

    await fetchDailyUsage();

    setCart([]);
    setIsCartOpen(false);

    return;
  } catch (err) {
    toast.error(
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Failed to save daily usage"
    );

    return;
  }
}


  // existing code continues below...
  console.log("editIndentId =", editIndentId);
  console.log("activeTransactionType =", activeTransactionType);
    const validItems = cart.map(item => ({
  stockItemId: item.stockItemId || item._id || item.stockRecordId,
  qtyBaseUnit: limitTo3Decimals(
    mode === "daily"
      ? item.qtyBaseUnit
      : item.requestedQty
  ),
  stockRecordId: item.stockRecordId
})).filter(it =>
  !isNaN(it.qtyBaseUnit) &&
  Number(it.qtyBaseUnit) !== 0
); // Only submit quantities > 0

    if (
  validItems.length === 0 &&
  !(
    activeTransactionType === "indent" &&
    editIndentId &&
    editProtectedItems.length > 0
  )
) {
  return toast.error("Add valid quantities");
}
    if (
  (activeTransactionType === "request" ||
   activeTransactionType === "indent") &&
  !requestReason.trim()
) {
  return toast.error("Reason required");
}

    const loadingToast = toast.loading("Processing...");
    try {
        if (activeTransactionType === "transfer") {

  if (!transferDestination) {
    toast.error("Select destination godown");
    return;
  }

  await api.post("/user-transfers", {
    toGodownId: transferDestination,
    items: validItems.map(item => ({
      stockItemId: item.stockItemId,
      qtyBaseUnit: item.qtyBaseUnit
    }))
  });

  toast.success("Transfer Sent");

  setTransferDestination("");
  setCart([]);
  setIsCartOpen(false);

  await fetchItems(false);

  return;
}
      if (activeTransactionType === "indent") {
        // Keep admin-converted and already-received products in the database,
        // even though they are intentionally hidden from the editable cart.
        const protectedItems = editIndentId
          ? editProtectedItems.map(item => ({
              stockItemId: item.stockItemId,
              qtyBaseUnit: item.qtyBaseUnit
            }))
          : [];

        const payload = {
          items: [...validItems, ...protectedItems],
          note: requestReason,
          targetDate: requestDate.toISOString()
        };
 console.log("Submitting with ID:", editIndentId);

if (editIndentId !== null && editIndentId !== undefined) {
  await api.put(
    `/indent-requests/${editIndentId}`,
    payload
  );

  toast.success("Indent Updated!");
} else {
  await api.post(
    "/indent-requests",
    payload
  );

  toast.success("Indent Sent!");
}
       
      } else if (activeTransactionType === "request") {

  await api.post("/requests", {
    requestType,
    items: validItems,
    reason: requestReason,
    targetDate: requestDate.toISOString()
  });

  toast.success(
    requestType === "daily_usage"
      ? "Daily Usage Request Sent!"
      : "Stock Request Sent!"
  );
} else {


        await api.post("/orders", {
  items: validItems,
  date: selectedDate
});
        // await api.post("/orders", { items: validItems, date: new Date().toISOString() });
        toast.success("Usage Logged!");
      }

      setCart([]);
      setRequestReason("");
      setIsCartOpen(false);
    //   setEditIndent(null);
    setEditIndentId(null);  
    setEditProtectedItems([]);
    setEditLockedProductIds([]);
    setActiveTransactionType("usage");
    setRequestType("stock_request");
      await Promise.all([fetchItems(false), fetchIndents(), fetchMyRequests(), fetchMyOrders()]);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed");
    } finally {
      toast.dismiss(loadingToast);
    }
  };


const submitReceive = async () => {

 // NEW WORKFLOW: Incremental Purchase Order receipt (allows partial product batches)
  if (activeReceiveIndent?.purchaseOrderId) {
    const payload = [];

   for (const item of activeReceiveIndent.items || []) {
      // Skip items that were already finalized in an earlier submission
      if (item.isFinalized || Number(item.receivedQty || 0) > 0) {
        continue;
      }

      const stockItemId =
        item.stockItemId?._id || item.stockItemId;

      const value = receiveItems[stockItemId];

      // Skip items left blank so the user can receive them later
      if (value === "" || value === undefined || value === null) {
        continue;
      }

      const numericQty = Number(limitTo3Decimals(value));

      if (!Number.isFinite(numericQty) || numericQty <= 0) {
        return toast.error(
          `Enter a valid physical quantity greater than 0 for ${item.stockItemId?.name || "product"}`
        );
      }

      payload.push({
        stockItemId,
        physicalReceivedQty: numericQty
      });
    }

    if (payload.length === 0) {
      return toast.error("Enter received quantity for at least one product");
    }

    const loadingToast = toast.loading(
      "Updating Godown Stock..."
    );

    try {
      await api.post(
        `/procurement/purchase-orders/${activeReceiveIndent.purchaseOrderId}/godown-receipt`,
        { items: payload }
      );

      toast.success("Physical stock received successfully!");

      setIsReceiveView(false);
      setActiveReceiveIndent(null);
      setReceiveItems({});

      await Promise.all([
        fetchItems(false),
        fetchIndents(),
        fetchPendingReceipts()
      ]);

    } catch (err) {
      toast.error(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Failed to receive physical stock"
      );
    } finally {
      toast.dismiss(loadingToast);
    }

    return;
  }

  // EXISTING WORKFLOW: Keep manual indent receipt unchanged.
  const payload = Object.entries(receiveItems)
    .map(([stockItemId, qty]) => {
      const item = activeReceiveIndent.items.find(
        i => i.stockItemId._id === stockItemId
      );

      return {
        stockItemId,
        receivedQty: Number(limitTo3Decimals(qty)),
        status: item?.status
      };
    })
    .filter(p => {
      const item = activeReceiveIndent.items.find(
        i => i.stockItemId._id === p.stockItemId
      );

      const balance =
        Number(item.qtyBaseUnit || 0) -
        Number(item.receivedQty || 0);

      return (
        p.status === "approved" &&
        p.receivedQty > 0 &&
        balance > 0
      );
    });

  if (payload.length === 0) {
    return toast.error("Enter items to receive");
  }

  const loadingToast = toast.loading("Updating Inventory...");

  try {
    await api.post(
      `/indent-requests/${activeReceiveIndent._id}/receive`,
      { items: payload }
    );

    toast.success("Stock received!");

    setIsReceiveView(false);
    setActiveReceiveIndent(null);
    setReceiveItems({});

    await Promise.all([
      fetchItems(false),
      fetchIndents()
    ]);

  } catch (err) {
    toast.error(
      err.response?.data?.error || "Failed to receive stock"
    );
  } finally {
    toast.dismiss(loadingToast);
  }
};

  const handleEditIndent = async (indent) => {
    console.log("EDIT CLICKED:", indent._id);
    setActiveTransactionType("indent");
    setMode("stock");

    // Products converted by admin or with any received quantity are locked.
    // Hide them from the cart, but retain their original quantities for PUT.
    const isProtectedItem = (it) =>
      Number(it.convertedQty || 0) > 0 ||
      Number(it.receivedQty || 0) > 0 ||
      it.status === "converted";

    const protectedItems = (indent.items || [])
      .filter(isProtectedItem)
      .map(it => ({
        stockItemId: it.stockItemId?._id || it.stockItemId,
        qtyBaseUnit: Number(it.qtyBaseUnit || 0)
      }));
      const lockedProductIds = protectedItems
  .map(item => String(item.stockItemId?._id || item.stockItemId || ""))
  .filter(Boolean);

setEditLockedProductIds(lockedProductIds);


    const editableItems = (indent.items || []).filter(
      it => !isProtectedItem(it)
    );

    const mappedCart = editableItems.map(it => {
  const inventoryItem = items.find(
    x => x._id === it.stockItemId?._id ||
         x.stockRecordId === it.stockItemId?._id
  );

  return {
    stockRecordId: it.stockItemId?._id || it.stockItemId,
    stockItemId: it.stockItemId?._id || it.stockItemId,
    name: it.stockItemId?.name || "Unknown Item",
    unit: it.stockItemId?.unitId?.symbol || it.unit || "unit",
    requestedQty: it.qtyBaseUnit || 0,

    image:
      it.stockItemId?.imageUrl ||
      it.stockItemId?.image ||
      inventoryItem?.image ||
      ""
  };
});

    setEditProtectedItems(protectedItems);
    setCart(mappedCart);
    setRequestReason(indent.note || "");
    setRequestDate(new Date(indent.targetDate || indent.createdAt));
    // setEditIndent(indent);
setEditIndentId(indent._id);
    setIsActivityLogOpen(false);
    await fetchItems(true); 
    setItems(prevItems => {
  const cartIds = mappedCart.map(i => i.stockRecordId);

  // Add missing items from inventory
  const merged = prevItems.map(item => {
    const inCart = mappedCart.find(c => c.stockRecordId === item.stockRecordId);
    return inCart ? { ...item, currentQty: item.currentQty } : item;
  });

  return merged;
});
    setIsCartOpen(true);
  };

const isItemFullyConverted = (item) => {
  if (item.status === "rejected") return true;

  const requestedQty = Number(item.qtyBaseUnit || 0);
  const convertedQty = Number(item.convertedQty || 0);

  return (
    item.status === "converted" ||
    (requestedQty > 0 &&
      convertedQty >= requestedQty - 0.000001)
  );
};

const isIndentFullyConverted = (indent) => {
  const activeItems = (indent.items || []).filter(
    (item) => item.status !== "rejected"
  );

  return (
    activeItems.length > 0 &&
    activeItems.every(isItemFullyConverted)
  );
};

const hasAdminCreatedAllocationForCurrentGodown = (po) => {
  const godownId = getCurrentGodownId();
  if (!godownId) return false;

  // Never show "INDENT BY ADMIN" if this PO came from a user indent request
  const hasUserSourceRequests =
    Array.isArray(po.indentId?.sourceRequestIds) &&
    po.indentId.sourceRequestIds.length > 0;

  if (hasUserSourceRequests) return false;

  return (po.items || []).some((item) =>
    (item.godownQuantities || []).some(
      (allocation) =>
        String(allocation.godownId?._id || allocation.godownId) ===
          String(godownId) &&
        Number(allocation.approvedQty || 0) > 0
    )
  );
};

// Get received quantity belonging ONLY to the original user request.
// Admin-created godown allocations are excluded.
// Get the ACTUAL physical quantity received by this user's godown.
// Uses the same godownQuantities[].receivedQty field as Purchase History.
const getDisplayedReceivedQty = (item, indent) => {
  const godownId = getCurrentGodownId();

  const stockItemId = String(
    item.stockItemId?._id || item.stockItemId || ""
  );

  if (!stockItemId || !godownId || !indent?._id) {
    return Number(item.historyReceivedQty ?? item.receivedQty ?? 0);
  }

  let actualReceivedQty = 0;
  let matchingPurchaseOrderFound = false;

  pendingReceipts.forEach((po) => {
    // Match this Purchase Order with the original user indent.
    const sourceMatches = (
      po.indentId?.sourceRequestIds || []
    ).some((sourceId) =>
      String(sourceId?._id || sourceId) === String(indent._id)
    );

    if (!sourceMatches) return;

    (po.items || []).forEach((poItem) => {
      const poStockItemId = String(
        poItem.stockItemId?._id || poItem.stockItemId || ""
      );

      if (poStockItemId !== stockItemId) return;

      const allocation = (poItem.godownQuantities || []).find(
        (entry) =>
          String(entry.godownId?._id || entry.godownId) ===
          String(godownId)
      );

      if (!allocation) return;

      matchingPurchaseOrderFound = true;

      // Actual physical quantity received by the user.
      actualReceivedQty += Number(allocation.receivedQty || 0);
    });
  });

  // Prefer actual Purchase Order receipt history when available.
  if (matchingPurchaseOrderFound) {
    return Number(actualReceivedQty.toFixed(3));
  }

  // Fallback for older/manual indent receipts.
  return Number(
    item.historyReceivedQty ??
    item.receivedQty ??
    0
  );
};
const combinedIndentHistory = [
  ...pendingReceipts
    .filter(hasAdminCreatedAllocationForCurrentGodown)
    .map((po) => ({
      type: "admin",
      data: po,
      date: po.indentId?.createdAt || po.createdAt || po.updatedAt
    })),

  ...indents.map((indent) => ({
    type: "user",
    data: indent,
    date: indent.createdAt
  }))
]
  .filter((entry) => isSameDay(entry.date, selectedHistoryDate))
  .sort((a, b) => new Date(b.date) - new Date(a.date));
 

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-24 font-sans text-slate-900">
      <header className="bg-white sticky top-0 z-40 shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center mb-3">
            <div className="flex flex-col">
              <h1 className="text-xl font-black italic uppercase leading-none">
                <span className="text-green-600">{userInfo?.godown?.name || "Inventory"}</span> Store
              </h1>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                {activeTransactionType === 'indent' ? 'Warehouse Mode' : activeTransactionType === 'request' ? 'Request Mode' : 'Kitchen Mode'}
              </span>
            </div>
            <button onClick={handleLogout} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase">Logout</button>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setIsActivityLogOpen(true); setIsReceiveView(false); }} className="flex-1 bg-gray-100 text-gray-800 py-2.5 rounded-xl font-black text-[10px] uppercase flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              History {indents.some(i => i.status === 'confirmed') && <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />}
            </button>
            <button onClick={() => setIsCartOpen(true)} className={`flex-1 ${activeTransactionType === 'indent' ? 'bg-orange-600' : (activeTransactionType === 'request' ? 'bg-blue-600' : 'bg-black')} text-white py-2.5 rounded-xl font-black text-[10px] flex items-center justify-center gap-2 shadow-lg uppercase transition-all`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              Cart <span className="bg-white/20 px-2 py-0.5 rounded text-[9px]">{cart.length}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-gray-100 p-3 sticky top-[125px] z-30 shadow-sm">
        <div className="max-w-7xl mx-auto">
          {activeTransactionType !== 'usage' && (
              <div className={`mb-3 p-3 rounded-xl flex justify-between items-center ${activeTransactionType === 'indent' ? 'bg-orange-50 border border-orange-100' : 'bg-blue-50 border border-blue-100'}`}>
                <p className={`text-[10px] font-black uppercase ${activeTransactionType === 'indent' ? 'text-orange-700' : 'text-blue-700'}`}>
                  🚀 Mode:
{
activeTransactionType === "indent"
? "Warehouse Indent"
: requestType === "daily_usage"
? "Daily Usage Request"
: "Stock Request"
}
                </p>
                <button
  onClick={() => {
    setActiveTransactionType("usage");
    setRequestType("stock_request");

    
    setEditIndentId(null);
setEditProtectedItems([]);
setEditLockedProductIds([]);
setRequestReason("");
    setRequestDate(new Date());
    setCart([]);
    setMode("stock");
    fetchItems(false);
   }} className="text-[10px] font-bold text-red-500 underline uppercase">Exit Mode</button>
              </div>
          )}
          <div className="relative">
            <div className="flex gap-2 mb-3">
  <button
  disabled={
    activeTransactionType === "request" &&
    requestType === "daily_usage"
  }
  onClick={() => {
    if (
      activeTransactionType === "request" &&
      requestType === "daily_usage"
    )
      return;

    setMode("stock");
    setCart([]);
  }}
  className={`px-4 py-2 rounded-xl font-bold transition ${
    activeTransactionType === "request" &&
    requestType === "daily_usage"
      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
      : mode === "stock"
      ? "bg-green-600 text-white"
      : "bg-white border"
  }`}
>
  Stock Consumption
</button>

<button
  disabled={
    activeTransactionType === "indent" ||
    (
      activeTransactionType === "request" &&
      requestType === "stock_request"
    )
  }
  onClick={() => {
    if (
      activeTransactionType === "indent" ||
      (
        activeTransactionType === "request" &&
        requestType === "stock_request"
      )
    )
      return;

    setMode("daily");
    setCart([]);
  }}
  className={`px-4 py-2 rounded-xl font-bold transition ${
    activeTransactionType === "indent" ||
    (
      activeTransactionType === "request" &&
      requestType === "stock_request"
    )
      ? "bg-gray-200 text-gray-400 cursor-not-allowed"
      : mode === "daily"
      ? "bg-blue-600 text-white"
      : "bg-white border"
  }`}
>
  Daily Usage
</button>
</div>
            <input type="text" placeholder={`Search items...`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-2xl py-3 px-11 text-xs font-bold outline-none" />
            {/* <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg> */}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        {loading ? (
            <div className="py-20 text-center uppercase font-black text-xs text-gray-400 animate-pulse">Syncing...</div>
        ) : filteredItems.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-8">
            {filteredItems.map((item) =>
  mode === "daily" ? (
    <DailyUsageCard
      key={item.stockItemId}
      item={item}
      onAdd={handleDailyUsageAdd}
    />
  ) : (
    <InventoryCard
      key={item.stockRecordId}
      item={item}
      isRequestMode={activeTransactionType !== "usage"}
      cartQty={
        cart.find(
          c => c.stockRecordId === item.stockRecordId
        )?.requestedQty || 0
      }
      onAddToCart={addToCart}
    />
  )
)}
          </div>
        ) : (
          <div className="py-20 text-center text-gray-400 font-black uppercase text-xs">No items found</div>
        )}
      </main>

      {isActivityLogOpen && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsActivityLogOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            
            <div className="p-6 border-b flex justify-between items-center bg-white sticky top-0 z-10">
              <div className="flex items-center gap-3">
                {isReceiveView && (
                  <button onClick={() => setIsReceiveView(false)} className="p-2 bg-gray-100 rounded-lg">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" /></svg>
                  </button>
                )}
                <h2 className="text-lg font-black uppercase italic">
                  {isReceiveView ? "Receive Stock" : "Activity & History"}
                </h2>
              </div>
              <button onClick={() => setIsActivityLogOpen(false)} className="text-2xl font-light">✕</button>
            </div>

            {!isReceiveView ? (
              <>
                <div className="px-4 py-2 border-b bg-gray-50 flex gap-1 overflow-x-auto">
                    {[
  { id: 'usage', label: 'Usage' },
  { id: 'requests', label: 'Requests' },
  { id: 'indents', label: 'Indents' },
  { id: 'transfer', label: 'Transfer' }
].map((tab) => (
                      <button key={tab.id} onClick={() => {
  setLogTab(tab.id);
  setSelectedHistoryDate("");

  if (tab.id === "indents") {
    fetchIndents();
    fetchPendingReceipts();
  }
}} className={`flex-none px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all border ${logTab === tab.id ? 'bg-black text-white border-black shadow-md' : 'bg-white text-gray-400 border-gray-200'}`}>{tab.label}</button>
                    ))}
                </div>
                <div className="px-4 py-3 bg-white border-b">
                   <DatePicker selected={selectedHistoryDate ? new Date(selectedHistoryDate) : null} onChange={(date) => setSelectedHistoryDate(date ? date.toISOString().split('T')[0] : "")} customInput={<CustomDateInput placeholder={`Filter by Date`} />} wrapperClassName="w-full" isClearable />
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {logTab === "transfer" && (
  <div className="space-y-4">

   <div className="space-y-3">

  <button
    onClick={() => {
      setActiveTransactionType("transfer");
      setMode("stock");
      setCart([]);
      setTransferDestination("");
      setTransferDate(new Date());

      fetchItems(false);

      setIsActivityLogOpen(false);
      setShowTransfer(true);
    }}
    className="w-full bg-blue-600 text-white py-3 rounded-xl font-black text-[11px] uppercase"
  >
    + Transfer Stock
  </button>
  

  <UserTransferPage />

</div>

  </div>
)}

                  {logTab === "usage" && (
  <>
    {/* DAILY USAGE */}
  {usageHistory.map(row => (
  <div
    key={`${row.type}-${row._id}`}
    className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm"
  >
    <div className="flex justify-between mb-3">

     <div>
  <div className="text-[10px] font-black">
    {new Date(row.historyTime).toLocaleDateString()}
  </div>

  <div className="text-[9px] text-gray-500 font-bold">
    {new Date(row.historyTime).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    })}
  </div>
</div>

      <span
        className={`text-[8px] font-black px-2 py-1 rounded ${
          row.type === "daily"
            ? "bg-blue-100 text-blue-700"
            : "bg-green-100 text-green-700"
        }`}
      >
        {row.type === "daily"
          ? "DAILY USAGE"
          : "CONSUMPTION"}
      </span>

    </div>

    {row.items.map((it, idx) => (
      <div
        key={idx}
        className="flex items-center text-[10px]"
      >
        <span className="font-medium whitespace-nowrap">
          {it.stockItemId?.name}
        </span>

        <span className="flex-1 border-b border-dotted border-gray-400 mx-2"></span>

        <span className="font-bold whitespace-nowrap">
          {it.qtyBaseUnit}
        </span>
      </div>
    ))}
  </div>
))}
  </>
)}
                    
                    {logTab === 'requests' && (
                        <>
                         <div className="grid grid-cols-2 gap-2 mb-4">

  <button
    onClick={() => {
  setActiveTransactionType("request");
  setRequestType("stock_request");
  setMode("stock");
  setCart([]);
  setIsActivityLogOpen(false);
  fetchItems(false);
}}
    className="bg-blue-600 text-white py-3 rounded-xl font-black text-[11px] uppercase"
  >
    + Stock Request
  </button>

  <button
    onClick={() => {
  setActiveTransactionType("request");
  setRequestType("daily_usage");
  setMode("daily");
  setCart([]);
  setIsActivityLogOpen(false);
  fetchItems(true);
}}
    className="bg-indigo-600 text-white py-3 rounded-xl font-black text-[11px] uppercase"
  >
    + Daily Usage Request
  </button>

</div>
                          
{requests.filter(r =>
  isSameDay(
    r.targetDate || r.createdAt,
    selectedHistoryDate
  )
).map((req) => (
                            
                            <div key={req._id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                              <div className="flex justify-between items-start mb-2">
                                <span className={`text-[8px] font-black px-2 py-1 rounded uppercase ${req.status === 'approved' ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>{req.status}</span>
                                {req.requestType === "daily_usage" ? (
  <span className="ml-2 text-[8px] font-black px-2 py-1 rounded uppercase bg-blue-100 text-blue-700">
    DAILY USAGE
  </span>
) : (
  <span className="ml-2 text-[8px] font-black px-2 py-1 rounded uppercase bg-green-100 text-green-700">
    STOCK REQUEST
  </span>
)}
                                <span className="text-[9px] font-black text-gray-800">
  {new Date(
    req.targetDate || req.createdAt
  ).toLocaleDateString()}
</span>
                                {/* <span className="text-[9px] font-black text-gray-800">{new Date(req.createdAt).toLocaleDateString()}</span> */}
                              </div>
                              <p className="text-[10px] font-bold text-gray-500 mb-2 italic">"{req.reason || 'No reason'}"</p>
                              <div className="space-y-1">
                                {req.items.map((it, idx) => (
  <div
    key={idx}
    className="flex items-center text-[10px] font-black text-blue-600"
  >
    <span className="uppercase whitespace-nowrap">
      {it.stockItemId?.name}
    </span>

    <span className="flex-1 border-b border-dotted border-gray-400 mx-2"></span>

    <span className="whitespace-nowrap">
      {it.qtyBaseUnit} {it.stockItemId?.unitId?.symbol || it.unit}
    </span>
  </div>
))}
                              </div>
                            </div>
                          ))}
                        </>
                    )}

                    {logTab === 'indents' && (
                        <>
                          <button onClick={() => {
  setActiveTransactionType("indent");
  setMode("stock");      // Force Stock mode
  setEditIndentId(null);
setEditProtectedItems([]);
setEditLockedProductIds([]);
setCart([]);
  setIsActivityLogOpen(false);
  fetchItems(true);
}} className="w-full bg-orange-600 text-white py-3 rounded-xl font-black text-[11px] uppercase shadow-md mb-4">+ Create Indent</button>

{combinedIndentHistory.map((entry) => {

  // =====================================
  // ADMIN-CREATED INDENT
  // =====================================
  if (entry.type === "admin") {
    const po = entry.data;

    const currentGodownId =
      userInfo?.godown?._id ||
      userInfo?.godownId?._id ||
      userInfo?.godownId;

    return (
      <details
        key={`admin-${po._id}`}
        className="group bg-white border border-orange-200 rounded-2xl mb-3 shadow-sm overflow-hidden"
      >
        <summary className="list-none cursor-pointer p-4 flex justify-between items-center">
          <div className="flex-1">
            <span className="text-[8px] font-black px-2 py-1 rounded bg-orange-100 text-orange-700 uppercase">
              INDENT BY ADMIN
            </span>

            <p className="text-[10px] font-bold text-gray-900 mt-2">
              Purchase Order: {String(po._id).slice(-8).toUpperCase()}
            </p>

            <p className="text-[9px] text-gray-400 font-bold mt-1">
              {po.indentId?.indentNumber || "Admin Created Indent"}
            </p>

            <p className="text-[9px] text-gray-400 mt-1">
              {entry.date
                ? new Date(entry.date).toLocaleString()
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-2">
          {po.receiptSubmitted ? (
  <span className="text-[9px] font-black uppercase text-green-700 bg-green-100 px-3 py-2 rounded-lg">
    RECEIVED
  </span>
) : hasGodownPendingReceipt(po) ? (
  <button
    type="button"
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      openAdminIndentReceipt(po);
    }}
    className="text-[8px] px-3 py-2 bg-green-600 text-white rounded-lg font-black uppercase"
  >
    RECEIVE
  </button>
) : null}

            <svg
              className="h-4 w-4 text-gray-300 group-open:rotate-180 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </summary>

        <div className="px-4 pb-4 border-t pt-3 bg-gray-50/30">
          <div className="flex justify-between text-[8px] font-black uppercase text-gray-400 mb-2">
            <span>Product</span>
            <span>Received Quantity</span>
          </div>

          {(po.items || []).map((item, index) => {
            const godownEntry = (item.godownQuantities || []).find(
              (entry) =>
                String(entry.godownId?._id || entry.godownId) ===
                String(currentGodownId)
            );

            if (!godownEntry) return null;

            return (
              <div
                key={index}
                className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
              >
                <span className="text-[10px] font-black uppercase text-gray-700">
                  {item.stockItemId?.name}
                </span>

                <span className="text-[10px] font-black text-green-600">
                  {Number(godownEntry.receivedQty || 0).toFixed(3)}{" "}
                  {item.stockItemId?.unitId?.symbol || "unit"}
                </span>
              </div>
            );
          })}
        </div>
      </details>
    );
  }

  // =====================================
  // USER-CREATED INDENT
  // =====================================
  const indent = entry.data;

  const activeItems = (indent.items || []).filter(
    item => item.status !== "rejected"
  );

  const isItemFullyConverted = (item) => {
    const requestedQty = Number(item.qtyBaseUnit || 0);
    const convertedQty = Number(item.convertedQty || 0);

    if (item.status === "converted") return true;

    return (
      requestedQty > 0 &&
      convertedQty >= requestedQty - 0.000001
    );
  };

  const isFullyConverted =
    activeItems.length > 0 &&
    activeItems.every(isItemFullyConverted);

  const hasConvertedProducts = (indent.items || []).some(item =>
    Number(item.convertedQty || 0) > 0 ||
    item.status === "converted"
  );

const isFullyReceived =
    isFullyConverted &&
    activeItems.length > 0 &&
    activeItems.every(item => {
      const convertedQty = Number(item.convertedQty || 0);
      const receivedQty = getDisplayedReceivedQty(item, indent);

      return convertedQty > 0 && receivedQty > 0;
    });

  return (
    <details
      key={`user-${indent._id}`}
      className="group bg-white border border-gray-100 rounded-2xl mb-3 shadow-sm overflow-hidden"
    >
      <summary className="list-none cursor-pointer p-4 flex justify-between items-center">
        <div className="flex-1">
          <span
            className={`text-[8px] font-black px-2 py-1 rounded uppercase ${
              isFullyReceived
                ? "bg-blue-100 text-blue-600"
                : indent.items?.some(item =>
    getDisplayedReceivedQty(item, indent) > 0
  )
    ? "bg-yellow-100 text-yellow-600"
                : indent.status === "confirmed"
                ? "bg-green-100 text-green-600"
                : "bg-red-100 text-red-600"
            }`}
          >
            {isFullyReceived
              ? "received"
              : indent.items?.some(item =>
  getDisplayedReceivedQty(item, indent) > 0
)
              ? "partially received"
              : indent.status}
          </span>

          <p className="text-[10px] font-bold text-gray-900 mt-1">
            Ref: {new Date(indent.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex items-center gap-2">

          {!isFullyConverted && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleEditIndent(indent);
              }}
              className="text-[8px] px-2 py-1 bg-blue-600 text-white rounded font-black uppercase"
            >
              EDIT
            </button>
          )}

          {!hasConvertedProducts && !isFullyConverted && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDeleteIndent(indent._id);
              }}
              className="text-[8px] px-2 py-1 bg-red-600 text-white rounded font-black uppercase"
            >
              DELETE
            </button>
          )}

          {hasPendingPhysicalReceipt(indent) && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openSupplierConfirmedReceipt(indent);
              }}
              className="text-[8px] px-2 py-1 bg-green-600 text-white rounded font-black uppercase"
            >
              RECEIVE
            </button>
          )}

          <svg
            className="h-4 w-4 text-gray-300 group-open:rotate-180 transition-transform"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </summary>

      <div className="px-4 pb-4 border-t pt-3 bg-gray-50/30">
        <div className="flex justify-between text-[8px] font-black uppercase text-gray-400 mb-2 px-1">
          <span>Item</span>
          <div className="flex gap-6">
            <span>Ordered</span>
            <span>Received</span>
          </div>
        </div>

        {(indent.items || []).map((it, idx) => (
          <div
            key={`${it.stockItemId?._id || idx}-${idx}`}
            className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0"
          >
            <span className="text-[10px] font-black uppercase text-gray-700">
              {it.stockItemId?.name}
            </span>

            <div className="flex gap-6 items-center">
              {it.status === "rejected" ? (
                <span className="text-[8px] font-black uppercase px-2 py-1 rounded bg-red-100 text-red-600">
                  REJECTED
                </span>
              ) : it.status === "converted" ||
                Number(it.convertedQty || 0) >=
                  Number(it.qtyBaseUnit || 0) - 0.000001 ? (
                <span className="text-[8px] font-black uppercase px-2 py-1 rounded bg-green-100 text-green-600">
                  APPROVED
                </span>
              ) : (
                <span className="text-[8px] font-black uppercase px-2 py-1 rounded bg-gray-100 text-gray-600">
                  PENDING
                </span>
              )}

              <span className="text-[10px] font-bold text-gray-400">
                {Number(it.qtyBaseUnit || 0).toFixed(3)}{" "}
                {it.stockItemId?.unitId?.symbol || "unit"}
              </span>

              <span
                className={`text-[10px] font-black ${
  getDisplayedReceivedQty(it) > 0
    ? "text-green-600"
    : "text-gray-300"
}`}
              >
               {getDisplayedReceivedQty(it, indent).toFixed(3)}{" "}
{it.stockItemId?.unitId?.symbol || "unit"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
})}

                        </>
                    )}




                    
                </div>
              </>
            ) : (
              /* RECEIVE VIEW */
              <div className="flex flex-col h-full overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4">
                  <div className="bg-green-50 p-4 rounded-2xl mb-4 border border-green-100">
                    <p className="text-[10px] font-black text-green-800 uppercase">Updating Godown Stock</p>
                    <p className="text-[8px] font-bold text-green-600">Enter physical quantities received from warehouse.</p>
                  </div>
                  <table className="w-full">
                    <thead>
                      <tr className="text-[9px] font-black uppercase text-gray-400 border-b">
                        <th className="pb-2 text-left">Item</th>
                        <th className="pb-2 text-center">Ordered</th>
<th className="pb-2 text-center">Status</th>
<th className="pb-2 text-right">Received</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
  {activeReceiveIndent?.items
    ?.filter((item) => item.status === "approved" || item.status === "received")
    .map((item) => {
      const isFinalized = Boolean(item.isFinalized) || Number(item.receivedQty || 0) > 0;
      const isEditable = item.status === "approved" && !isFinalized;

      return (
        <tr
          key={item.stockItemId?._id}
          className={isFinalized ? "opacity-60 bg-gray-50/60" : ""}
        >
          <td className="py-4 text-[10px] font-black uppercase leading-tight pr-2">
            {item.stockItemId?.name}
          </td>

          <td className="py-4 text-center text-[10px] font-bold text-gray-500">
            {Number(item.qtyBaseUnit || 0).toFixed(3)}{" "}
            {item.stockItemId?.unitId?.symbol || "unit"}
          </td>

          <td className="text-[8px] font-black uppercase text-center">
            {isFinalized ? (
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                RECEIVED
              </span>
            ) : item.status === "approved" ? (
              <span className="text-green-600">APPROVED</span>
            ) : (
              <span className="text-red-500">REJECTED</span>
            )}
          </td>

          <td className="py-4 text-right">
            <input
              type="number"
              min="0.001"
              step="0.001"
              value={
                isFinalized
                  ? Number(item.receivedQty || 0).toFixed(3)
                  : receiveItems[item.stockItemId?._id] ?? ""
              }
              disabled={!isEditable}
              placeholder={isEditable ? "0.000" : ""}
              className={`w-20 p-2 text-right text-xs font-black rounded-xl border ${
                isFinalized
                  ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                  : isEditable
                  ? "bg-gray-50 border-gray-200 focus:border-green-500"
                  : "bg-red-50 border-red-200 text-red-400 cursor-not-allowed"
              }`}
              onChange={(e) => {
                if (!isEditable) return;

                const raw = e.target.value;
                if (!/^\d*(\.\d{0,3})?$/.test(raw)) {
                  return;
                }

                setReceiveItems((prev) => ({
                  ...prev,
                  [item.stockItemId?._id]: raw,
                }));
              }}
            />
          </td>
        </tr>
      );
    })}                    
                    </tbody>
                  </table>
                </div>
                <div className="p-6 border-t bg-white sticky bottom-0">
                  <button onClick={submitReceive} className="w-full py-4 bg-green-600 text-white rounded-2xl font-black uppercase italic shadow-xl hover:bg-green-700 transition-colors">
                    Confirm & Update Stock
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- CART DRAWER --- */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsCartOpen(false)} />
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-lg font-black uppercase italic">
{
activeTransactionType === "request"
? requestType === "daily_usage"
    ? "Review Daily Usage Request"
    : "Review Stock Request"
: `Review ${activeTransactionType}`
}
</h2>
              <button onClick={() => { setIsCartOpen(false);  }} className="text-2xl font-light">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeTransactionType !== "usage" && (
                <div className={`p-4 rounded-2xl border space-y-4 ${activeTransactionType === "indent" ? "bg-orange-50 border-orange-100" : "bg-blue-50 border-blue-100"}`}>
                  <DatePicker selected={requestDate} onChange={(date) => setRequestDate(date)} customInput={<CustomDateInput />} wrapperClassName="w-full" />
                  <textarea rows="2" placeholder="Note/Reason..." className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-xs font-bold outline-none" value={requestReason} onChange={(e) => setRequestReason(e.target.value)} />
                </div>
              )}
            
              {cart.map(item => (
                <div key={item.stockRecordId} className="flex gap-4 items-center p-3 rounded-2xl border bg-gray-50 border-gray-100">
                    <div className="w-10 h-10 bg-white rounded-xl overflow-hidden flex items-center justify-center border border-gray-200">
                      <img 
                        src={(item.image && item.image !== "null") ? item.image : `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}`} 
                        alt="" 
                        className="w-full h-full object-contain"
                        onError={(e) => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}`; }}
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-[10px] font-black uppercase text-gray-800 line-clamp-1">{item.name}</p>
                      <p className="text-[8px] text-gray-400 font-bold uppercase">{item.unit}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                           const current =
  parseFloat(
    mode === "daily"
      ? item.qtyBaseUnit
      : item.requestedQty
  ) || 0;
                            // Only allow decrement if > 0
                            if (current > 0) {
  if (mode === "daily") {
    handleDailyUsageAdd(
      item,
      limitTo3Decimals(current - 1)
    );
  } else {
    addToCart(
      item,
      limitTo3Decimals(current - 1)
    );
  }
}
                        }} 
                        className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-sm font-black"
                      >
                        -
                      </button>
                      <input
  type="text"
  inputMode="decimal"
  className="text-[11px] font-black w-12 text-center bg-transparent outline-none"
  value={
    mode === "daily"
      ? item.qtyBaseUnit ?? ""
      : item.requestedQty ?? ""
  }
                        onChange={(e) => {
                          const val = e.target.value;
                          // REGEX PROTECTION: Only allows positive digits and a single dot. 
                          // No '-' allowed.
                          if (
  val === "" ||
  (activeTransactionType === "request"
    ? /^-?\d*(\.\d{0,3})?$/.test(val)
    : /^\d*(\.\d{0,3})?$/.test(val))
) {
  if (mode === "daily") {
  handleDailyUsageAdd(item, val);
} else {
  addToCart(item, val);
}
}
                        }}
                      />
                      <button
  onClick={() => {
    const current =
      parseFloat(
        mode === "daily"
          ? item.qtyBaseUnit
          : item.requestedQty
      ) || 0;

    if (mode === "daily") {
      handleDailyUsageAdd(
        item,
        limitTo3Decimals(current + 1)
      );
    } else {
      addToCart(
        item,
        limitTo3Decimals(current + 1)
      );
    }
  }}
  className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-sm font-black"
>
  +
</button>
                      <button
  onClick={() => {
    setCart(prev =>
      prev.filter(i =>
  mode === "daily"
    ? i.stockItemId !== item.stockItemId
    : i.stockRecordId !== item.stockRecordId
)
    );
  }}
  className="w-7 h-7 rounded-lg bg-red-500 text-white flex items-center justify-center text-sm font-black"
>
  ✕
</button>
                    </div>
                </div>
              ))}
            </div>
            {(cart.length > 0 ||
  (activeTransactionType === "indent" &&
   editIndentId &&
   editProtectedItems.length > 0)) && (
  <div className="p-6 border-t bg-white space-y-3">
{activeTransactionType === "transfer" && (
  <div>
    <label className="block text-[10px] font-black uppercase text-gray-500 mb-2">
      Destination Godown
    </label>

    <select
      value={transferDestination}
      onChange={(e) => setTransferDestination(e.target.value)}
      className="w-full border rounded-xl px-3 py-3 text-xs font-bold"
    >
      <option value="">Select Godown</option>

      {godowns
        .filter(g => g._id !== userInfo?.godown?._id)
        .map(g => (
          <option key={g._id} value={g._id}>
            {g.name}
          </option>
      ))}
    </select>
  </div>
)}
    {activeTransactionType === "usage" && (
      <div>
        <label className="block text-[10px] font-black uppercase text-gray-500 mb-2">
          Select Date
        </label>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) =>
            setSelectedDate(e.target.value)
          }
          className="w-full border rounded-xl px-3 py-3 text-xs font-bold"
        />
      </div>
    )}

    <button
      onClick={handleSubmit}
      className={`w-full py-4 rounded-2xl font-black uppercase italic tracking-widest shadow-xl ${
        activeTransactionType === "indent"
          ? "bg-orange-600"
          : activeTransactionType === "request"
          ? "bg-blue-600"
          : "bg-black"
      } text-white`}
    >
      {
activeTransactionType === "request"
? requestType === "daily_usage"
    ? "Submit Daily Usage Request"
    : "Submit Stock Request"
: `Submit ${activeTransactionType}`
}
    </button>

  </div>
)}
            
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientStore;





