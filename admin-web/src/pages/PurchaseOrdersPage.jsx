

// import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
// import { api } from "../api.js";
// import { useToast } from "../toast.jsx";
// import * as XLSX from "xlsx";
// import {
//   Search,
//   CheckCircle2,
//   PackageCheck,
//   History,
//   Download,
//   Truck,
//   Plus,
//   Pencil,
//   Users,
//   BookOpen,
//   FileText
// } from "lucide-react";

// export const PurchaseOrdersPage = () => {
//   const { showToast } = useToast();
//   const [view, setView] = useState("history");
//   // history | create | suppliers | ledgers | bills
//   const [searchTerm, setSearchTerm] = useState("");
  
//   const [indents, setIndents] = useState([]);
//   const [purchaseOrders, setPurchaseOrders] = useState([]);
//   const [stockItems, setStockItems] = useState([]);
//   const [godowns, setGodowns] = useState([]);
//   const [selectedIndentId, setSelectedIndentId] = useState("");
//   const [editableItems, setEditableItems] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [selectedPoId, setSelectedPoId] = useState(null);
//   const hasAutoSelectedInitialPO = useRef(false);
//   const [suppliers, setSuppliers] = useState([]);
//   const [selectedSupplierId, setSelectedSupplierId] = useState("");
//   const [poNumber, setPoNumber] = useState("");
//   const [isEditingPO, setIsEditingPO] = useState(false);
//   const [editPoNumber, setEditPoNumber] = useState("");
//   const [editPoPrices, setEditPoPrices] = useState({});
//   const [savingPoEdit, setSavingPoEdit] = useState(false);

//   // Reset edit mode whenever the user switches to a different PO
//   useEffect(() => {
//     setIsEditingPO(false);
//     setEditPoNumber("");
//     setEditPoPrices({});
//   }, [selectedPoId]);

//   const startEditingPO = () => {
//     if (!activePO) return;
//     setEditPoNumber(activePO.poNumber || activePO.invoiceNumber || activePO.indentId?.indentNo || "");

//     const initialPrices = {};
//     (activePO.items || []).forEach((item, idx) => {
//       const key = String(item.stockItemId?._id || item.stockItemId || idx);
//       initialPrices[key] = Number(item.unitPrice || 0);
//     });

//     setEditPoPrices(initialPrices);
//     setIsEditingPO(true);
//   };

//   const cancelEditingPO = () => {
//     setIsEditingPO(false);
//     setEditPoNumber("");
//     setEditPoPrices({});
//   };

//   const savePoChanges = async () => {
//     if (!activePO) return;

//     if (!editPoNumber.trim()) {
//       return showToast("PO number cannot be empty.", "error");
//     }

//     try {
//       setSavingPoEdit(true);

//       const updatedItems = (activePO.items || []).map((item, idx) => {
//         const sId = String(item.stockItemId?._id || item.stockItemId || idx);
//         const unitPrice = Math.max(0, Number(editPoPrices[sId] ?? item.unitPrice ?? 0));
//         return {
//           stockItemId: sId,
//           unitPrice,
//         };
//       });

//       await api.patch(`/procurement/purchase-orders/${activePO._id}`, {
//         poNumber: editPoNumber.trim(),
//         items: updatedItems,
//       });

//       showToast("Purchase Order updated successfully!", "success");
//       setIsEditingPO(false);
//       await load();
//     } catch (error) {
//       showToast(
//         error.response?.data?.message || "Failed to update Purchase Order.",
//         "error"
//       );
//     } finally {
//       setSavingPoEdit(false);
//     }
//   };

//   const emptySupplierForm = {
//     name: "",
//     contactPerson: "",
//     mobile: "",
//     email: "",
//     address: "",
//     gstNumber: "",
//     notes: "",
//   };

//   const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
//   const [editingSupplier, setEditingSupplier] = useState(null);
//   const [showSupplierForm, setShowSupplierForm] = useState(false);
//   const [savingSupplier, setSavingSupplier] = useState(false);
//   const [selectedLedgerSupplier, setSelectedLedgerSupplier] = useState(null);
//   const [supplierLedger, setSupplierLedger] = useState(null);
//   const [loadingLedger, setLoadingLedger] = useState(false);

//   const [showPaymentForm, setShowPaymentForm] = useState(false);
//   const [savingPayment, setSavingPayment] = useState(false);
//   const [poPaymentTarget, setPoPaymentTarget] = useState(null);
//   const [expandedLedgerPOs, setExpandedLedgerPOs] = useState({});
//   const [selectedBulkPOs, setSelectedBulkPOs] = useState({});
//   const [ledgerDateFilter, setLedgerDateFilter] = useState("all");
//   const [ledgerCustomFrom, setLedgerCustomFrom] = useState("");
//   const [ledgerCustomTo, setLedgerCustomTo] = useState("");
//   const [showBulkPayment, setShowBulkPayment] = useState(false);
//   const [savingBulkPayment, setSavingBulkPayment] = useState(false);
//   const [billDateFilter, setBillDateFilter] = useState("all");
//   const [billCustomFrom, setBillCustomFrom] = useState("");
//   const [billCustomTo, setBillCustomTo] = useState("");
//   const [showBillGenerator, setShowBillGenerator] = useState(false);
//   const [billNumberDraft, setBillNumberDraft] = useState("");
//   const [selectedBillItemIds, setSelectedBillItemIds] = useState([]);
//   const [savingBill, setSavingBill] = useState(false);

//   const emptyPaymentForm = {
//     amount: "",
//     method: "UPI",
//     reference: "",
//     notes: "",
//     paidAt: new Date().toISOString().slice(0, 10),
//   };

//   const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);

//   const openAddSupplier = () => {
//     setEditingSupplier(null);
//     setSupplierForm({ ...emptySupplierForm });
//     setShowSupplierForm(true);
//   };

//   const openEditSupplier = (supplier) => {
//     setEditingSupplier(supplier);

//     setSupplierForm({
//       name: supplier.name || "",
//       contactPerson: supplier.contactPerson || "",
//       mobile: supplier.mobile || "",
//       email: supplier.email || "",
//       address: supplier.address || "",
//       gstNumber: supplier.gstNumber || "",
//       notes: supplier.notes || "",
//     });

//     setShowSupplierForm(true);
//   };

//   const handleSupplierFormChange = (e) => {
//     const { name, value } = e.target;

//     setSupplierForm((prev) => ({
//       ...prev,
//       [name]: value,
//     }));
//   };

//   const saveSupplier = async (e) => {
//     e.preventDefault();

//     if (!supplierForm.name.trim()) {
//       return showToast("Supplier name is required", "error");
//     }

//     try {
//       setSavingSupplier(true);
//       const payload = { ...supplierForm };

//       if (editingSupplier) {
//         await api.put(
//           `/procurement/suppliers/${editingSupplier._id}`,
//           payload
//         );
//         showToast("Supplier updated successfully", "success");
//       } else {
//         await api.post("/procurement/suppliers", payload);
//         showToast("Supplier added successfully", "success");
//       }

//       setShowSupplierForm(false);
//       setEditingSupplier(null);
//       setSupplierForm({ ...emptySupplierForm });

//       await load();
//     } catch (error) {
//       showToast(
//         error.response?.data?.message || "Failed to save supplier",
//         "error"
//       );
//     } finally {
//       setSavingSupplier(false);
//     }
//   };

//   const toggleSupplierStatus = async (supplier) => {
//     try {
//       await api.patch(
//         `/procurement/suppliers/${supplier._id}/status`,
//         { active: supplier.active === false }
//       );

//       showToast(
//         supplier.active === false
//           ? "Supplier activated successfully"
//           : "Supplier deactivated successfully",
//         "success"
//       );

//       await load();
//     } catch (error) {
//       showToast(
//         error.response?.data?.message || "Failed to update supplier status",
//         "error"
//       );
//     }
//   };

//   const load = useCallback(async () => {
//     setLoading(true);
//     try {
//       const [indRes, poRes, stockRes, godownRes, supplierRes] =
//         await Promise.all([
//           api.get("/procurement/purchase-orders/purchased-indents"),
//           api.get("/procurement/purchase-orders"),
//           api.get("/inventory/stock-items"),
//           api.get("/inventory/godowns"),
//           api.get("/procurement/suppliers"),
//         ]);

//       const sortedPOs = (poRes.data || []).sort(
//         (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
//       );

//       setIndents(indRes.data || []);
//       setStockItems(stockRes.data || []);
//       setGodowns(godownRes.data || []);
//       setSuppliers(supplierRes.data || []);
//       setPurchaseOrders(sortedPOs);
//       if (!hasAutoSelectedInitialPO.current && sortedPOs.length > 0) {
//         setSelectedPoId(sortedPOs[0]._id);
//         hasAutoSelectedInitialPO.current = true;
//       }
//     } catch (error) {
//       showToast("Failed to load records", "error");
//     } finally {
//       setLoading(false);
//     }
//   }, [showToast]);

//   useEffect(() => { load(); }, [load]);

//   // ==========================================
//   // SUPPLIER LEDGER
//   // ==========================================

//   const openSupplierLedger = async (supplier) => {
//     setView("ledgers");
//     setSelectedLedgerSupplier(supplier || null);
//     setSupplierLedger(null);
//     setSelectedBulkPOs({});
//     setExpandedLedgerPOs({});
//     setLedgerDateFilter("all");
//     setLedgerCustomFrom("");
//     setLedgerCustomTo("");
//     setShowBulkPayment(false);

//     if (!supplier?._id) return;

//     setLoadingLedger(true);
//     try {
//       const response = await api.get(
//         `/procurement/suppliers/${supplier._id}/ledger`
//       );
//       setSupplierLedger(response.data);
//     } catch (error) {
//       showToast(
//         error.response?.data?.message || "Failed to load supplier ledger",
//         "error"
//       );
//     } finally {
//       setLoadingLedger(false);
//     }
//   };

//   const refreshSupplierLedger = async () => {
//     if (!selectedLedgerSupplier) return;

//     try {
//       const response = await api.get(
//         `/procurement/suppliers/${selectedLedgerSupplier._id}/ledger`
//       );
//       setSupplierLedger(response.data);
//     } catch (error) {
//       showToast("Failed to refresh supplier ledger", "error");
//     }
//   };

//   const matchesLedgerDateFilter = useCallback(
//     (dateValue) => {
//       if (ledgerDateFilter === "all") return true;
//       if (!dateValue) return false;

//       const itemDate = new Date(dateValue);
//       if (Number.isNaN(itemDate.getTime())) return false;

//       const now = new Date();
//       const startOfToday = new Date(
//         now.getFullYear(),
//         now.getMonth(),
//         now.getDate(),
//         0, 0, 0, 0
//       );
//       const endOfToday = new Date(
//         now.getFullYear(),
//         now.getMonth(),
//         now.getDate(),
//         23, 59, 59, 999
//       );

//       if (ledgerDateFilter === "day") {
//         return itemDate >= startOfToday && itemDate <= endOfToday;
//       }

//       if (ledgerDateFilter === "week") {
//         const dayOfWeek = now.getDay();
//         const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
//         const startOfWeek = new Date(startOfToday);
//         startOfWeek.setDate(startOfToday.getDate() - diffToMonday);
//         return itemDate >= startOfWeek && itemDate <= endOfToday;
//       }

//       if (ledgerDateFilter === "month") {
//         const startOfMonth = new Date(
//           now.getFullYear(),
//           now.getMonth(),
//           1,
//           0, 0, 0, 0
//         );
//         return itemDate >= startOfMonth && itemDate <= endOfToday;
//       }

//       if (ledgerDateFilter === "custom") {
//         if (ledgerCustomFrom) {
//           const [y, m, d] = ledgerCustomFrom.split("-").map(Number);
//           const fromDate = new Date(y, m - 1, d, 0, 0, 0, 0);
//           if (itemDate < fromDate) return false;
//         }
//         if (ledgerCustomTo) {
//           const [y, m, d] = ledgerCustomTo.split("-").map(Number);
//           const toDate = new Date(y, m - 1, d, 23, 59, 59, 999);
//           if (itemDate > toDate) return false;
//         }
//         return true;
//       }

//       return true;
//     },
//     [ledgerDateFilter, ledgerCustomFrom, ledgerCustomTo]
//   );

//   // ==========================================
//   // SUPPLIER PAYMENT
//   // ==========================================

//   const handlePaymentFormChange = (field, value) => {
//     setPaymentForm((prev) => ({
//       ...prev,
//       [field]: value,
//     }));
//   };

//   const openPoPaymentForm = (supplierSummary, purchaseOrderId) => {
//     if (!supplierSummary?.supplierId || !purchaseOrderId) {
//       showToast("Purchase Order or supplier information is missing.", "error");
//       return;
//     }

//     if (Number(supplierSummary.balanceAmount || 0) <= 0) {
//       showToast("This supplier's share of the PO is already fully paid.", "error");
//       return;
//     }

//     setPoPaymentTarget({
//       ...supplierSummary,
//       purchaseOrderId,
//     });

//     setPaymentForm({
//       ...emptyPaymentForm,
//       amount: "",
//     });

//     setShowPaymentForm(true);
//   };

//   const openSupplierPaymentForm = (supplier) => {
//     if (!supplier?._id) {
//       showToast("Supplier information is missing.", "error");
//       return;
//     }
//     setPoPaymentTarget({
//       supplierId: supplier._id,
//       supplierName: supplier.name || "Supplier",
//       isSupplierWide: true,
//     });
//     setPaymentForm({ ...emptyPaymentForm, amount: "" });
//     setShowPaymentForm(true);
//   };

//   const savePoPayment = async () => {
//     try {
//       const amount = Number(paymentForm.amount || 0);
//       const isSupplierWide = Boolean(poPaymentTarget?.isSupplierWide);
//       const balance = Number(poPaymentTarget?.balanceAmount || 0);

//       if (!amount || amount <= 0 || !Number.isFinite(amount)) {
//         showToast("Enter a valid payment amount.", "error");
//         return;
//       }

//       if (!isSupplierWide && amount > balance + 0.001) {
//         showToast(
//           `Payment cannot exceed the remaining balance of ₹${balance.toLocaleString("en-IN")}.`,
//           "error"
//         );
//         return;
//       }

//       setSavingPayment(true);

//       const paymentPayload = {
//         amount,
//         method: paymentForm.method,
//         reference: paymentForm.reference,
//         notes: paymentForm.notes,
//         paidAt: paymentForm.paidAt,
//       };
//       if (!isSupplierWide) paymentPayload.purchaseOrderId = poPaymentTarget.purchaseOrderId;

//       await api.post(
//         `/procurement/suppliers/${poPaymentTarget.supplierId}/payments`,
//         paymentPayload
//       );

//       showToast(
//         isSupplierWide ? "Supplier payment recorded successfully." : "Purchase Order payment recorded successfully.",
//         "success"
//       );

//       setShowPaymentForm(false);
//       setPoPaymentTarget(null);
//       setPaymentForm({ ...emptyPaymentForm });

//       await load();

//       if (selectedLedgerSupplier?._id === poPaymentTarget.supplierId) {
//         await refreshSupplierLedger();
//       }
//     } catch (error) {
//       console.error("PO payment error:", error);
//       showToast(
//         error.response?.data?.message || "Failed to record PO payment.",
//         "error"
//       );
//     } finally {
//       setSavingPayment(false);
//     }
//   };

//   // ==========================================
//   // BULK PURCHASE ORDER PAYMENT
//   // ==========================================

//   const toggleBulkPOSelection = (po) => {
//     setSelectedBulkPOs((prev) => {
//       const updated = { ...prev };
//       if (updated[po.poKey]) {
//         delete updated[po.poKey];
//       } else {
//         updated[po.poKey] = po;
//       }
//       return updated;
//     });
//   };

//   const openBulkPayment = () => {
//     const selected = Object.values(selectedBulkPOs);

//     if (!selected.length) {
//       showToast("Select at least one purchase order.", "info");
//       return;
//     }

//     setPaymentForm({ ...emptyPaymentForm, amount: "" });
//     setShowBulkPayment(true);
//   };

//   const saveBulkPayment = async () => {
//     const selected = Object.values(selectedBulkPOs).sort(
//       (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
//     );
//     const totalPayment = Number(paymentForm.amount || 0);
//     const selectedBalance = selected.reduce(
//       (sum, po) => sum + Number(po.balanceAmount || 0),
//       0
//     );

//     if (!selected.length) {
//       showToast("Please select purchase orders.", "error");
//       return;
//     }

//     if (!Number.isFinite(totalPayment) || totalPayment <= 0) {
//       showToast("Enter one valid total payment amount.", "error");
//       return;
//     }

//     if (totalPayment > selectedBalance + 0.001) {
//       showToast(
//         `Payment cannot exceed the combined outstanding balance of ₹${selectedBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}.`,
//         "error"
//       );
//       return;
//     }

//     let remainingAmount = Math.round(totalPayment * 100) / 100;
//     const allocations = selected
//       .map((po) => {
//         const allocation = Math.min(
//           Number(po.balanceAmount || 0),
//           remainingAmount
//         );
//         remainingAmount = Math.round((remainingAmount - allocation) * 100) / 100;
//         return { ...po, allocatedAmount: Math.round(allocation * 100) / 100 };
//       })
//       .filter((po) => po.allocatedAmount > 0);

//     try {
//       setSavingBulkPayment(true);

//       for (const po of allocations) {
//         const targetSupplierId = po.supplierId || selectedLedgerSupplier?._id;
//         await api.post(
//           `/procurement/suppliers/${targetSupplierId}/payments`,
//           {
//             amount: po.allocatedAmount,
//             method: paymentForm.method,
//             reference: paymentForm.reference,
//             notes: paymentForm.notes,
//             paidAt: paymentForm.paidAt,
//             purchaseOrderId: po.purchaseOrderId,
//           }
//         );
//       }

//       showToast(
//         `₹${totalPayment.toLocaleString("en-IN", { maximumFractionDigits: 2 })} recorded across ${allocations.length} purchase order(s).`,
//         "success"
//       );

//       setShowBulkPayment(false);
//       setSelectedBulkPOs({});
//       setPaymentForm({ ...emptyPaymentForm });
//       await load();
//       if (selectedLedgerSupplier?._id) {
//         await refreshSupplierLedger();
//       }
//     } catch (error) {
//       console.error("Bulk payment error:", error);
//       showToast(
//         error.response?.data?.message ||
//           "Bulk payment could not be completed fully. Refresh the ledger before retrying to avoid duplicate entries.",
//         "error"
//       );
//       await load();
//       if (selectedLedgerSupplier?._id) {
//         await refreshSupplierLedger();
//       }
//     } finally {
//       setSavingBulkPayment(false);
//     }
//   };

//   const getStockDetails = useCallback((id) => {
//     const item = stockItems.find(s => s._id === id);
//     if (!item) return { name: "Unknown Item", unit: "units", group: "General" };

//     const unitSymbol = item.unitId?.symbol || item.unit || "units";
//     const groupName = item.stockGroupId?.name || "General";
    
//     return {
//       name: item.name,
//       unit: unitSymbol,
//       group: groupName
//     };
//   }, [stockItems]);

//   const filteredPOs = useMemo(() => {
//     const term = searchTerm.toLowerCase();

//     return purchaseOrders.filter(po =>
//       (po.poNumber || po.invoiceNumber || po.indentId?.indentNo || "")
//         .toLowerCase()
//         .includes(term)
//     );
//   }, [purchaseOrders, searchTerm]);

//   const filteredSuppliers = useMemo(() => {
//     const term = searchTerm.toLowerCase();

//     return suppliers.filter((supplier) =>
//       [
//         supplier.name,
//         supplier.contactPerson,
//         supplier.mobile,
//         supplier.email,
//         supplier.gstNumber,
//       ]
//         .filter(Boolean)
//         .some((value) => String(value).toLowerCase().includes(term))
//     );
//   }, [suppliers, searchTerm]);

//   const activePO = useMemo(() => 
//     purchaseOrders.find(p => p._id === selectedPoId), 
//   [selectedPoId, purchaseOrders]);

//   const isAdminCreatedPO =
//     Boolean(activePO?.indentId?._id) &&
//     (!Array.isArray(activePO.indentId.sourceRequestIds) ||
//       activePO.indentId.sourceRequestIds.length === 0);

//   const pendingIntakeIndents = useMemo(() => {
//     const completedIndentIds = new Set(
//       purchaseOrders.map(po =>
//         String(po.indentId?._id || po.indentId || "")
//       )
//     );

//     return indents.filter(indent =>
//       !completedIndentIds.has(String(indent._id))
//     );
//   }, [indents, purchaseOrders]);

//   const historyGodowns = useMemo(() => {
//     const map = new Map();

//     (activePO?.items || []).forEach((item) => {
//       (item.godownQuantities || []).forEach((entry) => {
//         const id = String(entry.godownId?._id || entry.godownId || "");
//         if (!id) return;

//         const matchedGodown = godowns.find(
//           (g) => String(g._id) === id
//         );

//         map.set(id, {
//           id,
//           name:
//             entry.godownId?.name ||
//             matchedGodown?.name ||
//             "Unknown Godown",
//         });
//       });
//     });

//     return Array.from(map.values()).sort((a, b) =>
//       a.name.localeCompare(b.name)
//     );
//   }, [activePO, godowns]);

//   const historyGodownValuations = useMemo(() => {
//     return historyGodowns.map((godown) => {
//       let intakeAmount = 0;
//       let receivedAmount = 0;

//       (activePO?.items || []).forEach((item) => {
//         const allocation = (item.godownQuantities || []).find(
//           (entry) =>
//             String(entry.godownId?._id || entry.godownId || "") === godown.id
//         );

//         const unitPrice = Number(item.unitPrice || 0);
//         const intakeQty = Number(allocation?.approvedQty || 0);
//         const receivedQty = Number(allocation?.receivedQty || 0);

//         intakeAmount += intakeQty * unitPrice;
//         receivedAmount += receivedQty * unitPrice;
//       });

//       return {
//         ...godown,
//         intakeAmount,
//         receivedAmount,
//       };
//     });
//   }, [activePO, historyGodowns, isAdminCreatedPO]);

//   const totalReceivedAmount = historyGodownValuations.reduce(
//     (sum, godown) => sum + godown.receivedAmount,
//     0
//   );

//   const totalValuationAmount = Number(activePO?.totalAmount || 0);

//   const isTotalReceivedMatching =
//     Math.abs(totalReceivedAmount - totalValuationAmount) < 0.01;

//   const downloadExcel = () => {
//     if (!activePO) return;
//     const poNumberForExport =
//       activePO.poNumber ||
//       activePO.invoiceNumber ||
//       activePO.indentId?.indentNo ||
//       "N/A";

//     const orderDate = new Date(
//       activePO.receivedAt || activePO.createdAt
//     ).toLocaleDateString("en-GB");

//     const totalValuation = Number(activePO.totalAmount || 0);

//     const godownTotals = historyGodowns.map((godown) => ({
//       ...godown,
//       intakeAmount: 0,
//       receivedAmount: 0,
//     }));

//     const tableHeaders = [
//       "PRODUCT",
//       "GROUP",
//       ...historyGodowns.map((godown) => godown.name),
//       "SUBTOTAL",
//     ];

//     const rows = [];
//     let totalReceived = 0;

//     (activePO.items || []).forEach((item) => {
//       const details = getStockDetails(
//         item.stockItemId?._id || item.stockItemId
//       );

//       const unitPrice = Number(item.unitPrice || 0);

//       const row = [
//         `${details.name}\nRate: ₹${unitPrice} / ${details.unit}`,
//         details.group,
//       ];

//       historyGodowns.forEach((godown, index) => {
//         const allocation = (item.godownQuantities || []).find(
//           (entry) =>
//             String(entry.godownId?._id || entry.godownId || "") ===
//             godown.id
//         );

//         const intakeQty = Number(allocation?.approvedQty || 0);
//         const receivedQty = Number(allocation?.receivedQty || 0);

//         const intakeValue = intakeQty * unitPrice;
//         const receivedValue = receivedQty * unitPrice;

//         godownTotals[index].intakeAmount += intakeValue;
//         godownTotals[index].receivedAmount += receivedValue;

//         totalReceived += receivedValue;

//         row.push(receivedQty);
//       });

//       row.push(Number(item.amount || 0));
//       rows.push(row);
//     });

//     const excelRows = [
//       ["ORDER RECEIVED", orderDate],
//       ["TOTAL VALUATION", totalValuation],
//       ["TOTAL RECEIVED", totalReceived],
//       [],
//       ["GODOWN-WISE VALUATION"],
//       ["GODOWN", "INTAKE VALUE", "RECEIVED VALUE"],
//       ...godownTotals.map((godown) => [
//         godown.name,
//         godown.intakeAmount,
//         godown.receivedAmount,
//       ]),
//       [],
//       ["PURCHASE ORDER DETAILS"],
//       tableHeaders,
//       ...rows,
//     ];

//     const worksheet = XLSX.utils.aoa_to_sheet(excelRows);

//     worksheet["!cols"] = [
//       { wch: 32 },
//       { wch: 18 },
//       ...historyGodowns.map(() => ({ wch: 15 })),
//       { wch: 18 },
//     ];

//     worksheet["!rows"] = excelRows.map((row) => {
//       if (!row || row.length === 0) return { hpt: 10 };
//       if (typeof row[0] === "string" && row[0].includes("Rate:")) return { hpt: 38 };
//       if (row[0] === "PURCHASE ORDER DETAILS" || row[0] === "GODOWN-WISE VALUATION") return { hpt: 24 };
//       if (row.includes("PRODUCT")) return { hpt: 28 };
//       return { hpt: 22 };
//     });

//     const lastColumn = tableHeaders.length - 1;

//     worksheet["!merges"] = [
//       { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } },
//       { s: { r: 9, c: 0 }, e: { r: 9, c: lastColumn } },
//     ];

//     worksheet["!autofilter"] = {
//       ref: `A11:${XLSX.utils.encode_col(lastColumn)}${11 + rows.length}`,
//     };

//     const workbook = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(workbook, worksheet, "Purchase Order History");

//     XLSX.writeFile(
//       workbook,
//       `PO_${poNumberForExport !== "N/A" ? poNumberForExport : activePO._id}.xlsx`
//     );
//   };

//   useEffect(() => {
//     if (selectedIndentId) {
//       const indent = indents.find((i) => i._id === selectedIndentId);
//       if (indent?.items) {
//         setEditableItems(indent.items.map((it) => {
//           const sId = it.stockItemId?._id || it.stockItemId;
//           const details = getStockDetails(sId);

//           const godownQuantities = (it.godownQuantities || [])
//             .filter(
//               (entry) =>
//                 entry.godownId &&
//                 Number(entry.approvedQty || 0) > 0
//             )
//             .map((entry) => ({
//               godownId: entry.godownId?._id || entry.godownId,
//               godownName: entry.godownId?.name || "Unknown Godown",
//               approvedQty: Number(entry.approvedQty || 0),
//               initialQty: Number(entry.approvedQty || 0),
//             }));

//           const stockItem = stockItems.find(
//             (s) => String(s._id) === String(sId)
//           );

//           return {
//             stockItemId: sId,
//             name: details.name,
//             unit: details.unit,
//             group: details.group,
//             defaultSupplierId:
//               stockItem?.defaultSupplierId?._id ||
//               stockItem?.defaultSupplierId ||
//               "",
//             defaultSupplierName:
//               stockItem?.defaultSupplierId?.name || "Not assigned",
//             supplierId:
//               selectedSupplierId ||
//               stockItem?.defaultSupplierId?._id ||
//               stockItem?.defaultSupplierId ||
//               "",
//             orderedQty: godownQuantities.reduce(
//               (sum, entry) => sum + entry.approvedQty,
//               0
//             ),
//             unitPrice: Number(it.unitPrice || 0),
//             godownQuantities,
//           };
//         }));
//       }
//     } else {
//       setEditableItems([]);
//     }
//   }, [selectedIndentId, indents, getStockDetails, stockItems]);

//   const updateItemSupplier = (itemIndex, supplierId) => {
//     setEditableItems((prev) =>
//       prev.map((item, index) =>
//         index === itemIndex ? { ...item, supplierId } : item
//       )
//     );
//   };

//   const handleDefaultSupplierChange = (supplierId) => {
//     setSelectedSupplierId(supplierId);
//     setEditableItems((prev) =>
//       prev.map((item) => ({ ...item, supplierId }))
//     );
//   };

//   const updateGodownQty = (itemIndex, godownId, value) => {
//     setEditableItems((prev) => {
//       const newItems = [...prev];
//       const item = { ...newItems[itemIndex] };

//       const updatedGodowns = (item.godownQuantities || []).map((entry) => {
//         if (String(entry.godownId) === String(godownId)) {
//           return {
//             ...entry,
//             approvedQty: value === "" ? "" : value,
//           };
//         }
//         return entry;
//       });

//       item.godownQuantities = updatedGodowns;
//       item.orderedQty = updatedGodowns.reduce(
//         (sum, entry) => sum + (Number(entry.approvedQty) || 0),
//         0
//       );

//       newItems[itemIndex] = item;
//       return newItems;
//     });
//   };

//   const createPO = async () => {
//     if (!selectedIndentId) {
//       return showToast("Select an indent", "info");
//     }
//     if (!poNumber.trim()) {
//       return showToast(
//         "Please enter a PO number before creating the purchase order.",
//         "error"
//       );
//     }
//     if (!selectedSupplierId) {
//       return showToast(
//         "Please select a default supplier before creating the purchase order.",
//         "error"
//       );
//     }

//     const missingSupplierItem = editableItems.find(
//       (item) => !(item.supplierId || selectedSupplierId || item.defaultSupplierId)
//     );

//     if (missingSupplierItem) {
//       return showToast(
//         `Please select a supplier for ${missingSupplierItem.name}.`,
//         "error"
//       );
//     }

//     try {
//       setLoading(true);

//       const totalAmount = editableItems.reduce((sum, item) => {
//         const qty = (item.godownQuantities || []).reduce(
//           (total, entry) => total + Number(entry.approvedQty || 0),
//           0
//         );
//         return sum + qty * Number(item.unitPrice || 0);
//       }, 0);

//       const payload = {
//         indentId: selectedIndentId,
//         supplierId: selectedSupplierId || null,
//         poNumber: poNumber.trim(),
//         items: editableItems.map((item) => {
//           const orderedQty = (item.godownQuantities || []).reduce(
//             (sum, entry) => sum + Number(entry.approvedQty || 0),
//             0
//           );
//           const unitPrice = Number(item.unitPrice || 0);

//           return {
//             stockItemId: item.stockItemId,
//             supplierId: item.supplierId || selectedSupplierId || item.defaultSupplierId,
//             orderedQty,
//             unitPrice,
//             amount: orderedQty * unitPrice,
//             godownQuantities: item.godownQuantities.map((entry) => ({
//               godownId: entry.godownId,
//               approvedQty: Number(entry.approvedQty || 0),
//             })),
//           };
//         }),
//         totalAmount,
//         receivedAt: new Date().toISOString(),
//       };

//       const response = await api.post("/procurement/purchase-orders", payload);
//       const createdPoId = response.data?._id || response.data?.purchaseOrder?._id;
//       if (createdPoId) {
//         setSelectedPoId(createdPoId);
//       }

//       showToast("Purchase Order created successfully!", "success");

//       setSelectedIndentId("");
//       setSelectedSupplierId("");
//       setPoNumber("");
//       setEditableItems([]);
//       setView("history");

//       await load();
//     } catch (e) {
//       showToast("Error creating PO", "error");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const intakeGodowns = useMemo(() => {
//     const map = new Map();

//     editableItems.forEach((item) => {
//       (item.godownQuantities || []).forEach((entry) => {
//         if (entry.godownId) {
//           const id = String(entry.godownId);
//           map.set(id, {
//             id,
//             name: entry.godownName,
//           });
//         }
//       });
//     });

//     return Array.from(map.values()).sort((a, b) =>
//       a.name.localeCompare(b.name)
//     );
//   }, [editableItems]);

//   const overallApprovedQty = useMemo(
//     () =>
//       editableItems.reduce(
//         (sum, item) => sum + Number(item.orderedQty || 0),
//         0
//       ),
//     [editableItems]
//   );

//   const overallIntakeTotal = useMemo(
//     () =>
//       editableItems.reduce(
//         (sum, item) =>
//           sum + Number(item.orderedQty || 0) * Number(item.unitPrice || 0),
//         0
//       ),
//     [editableItems]
//   );

//   const godownAmountTotals = useMemo(
//     () =>
//       intakeGodowns.map((godown) => {
//         const amount = editableItems.reduce((sum, item) => {
//           const entry = (item.godownQuantities || []).find(
//             (g) => String(g.godownId) === godown.id
//           );
//           return sum + Number(entry?.approvedQty || 0) * Number(item.unitPrice || 0);
//         }, 0);

//         return {
//           ...godown,
//           amount,
//         };
//       }),
//     [intakeGodowns, editableItems]
//   );

//   // Split each Purchase Order by supplier so multi-supplier POs appear as separate supplier ledger rows
//   const allLedgerPOs = useMemo(() => {
//     const term = searchTerm.trim().toLowerCase();
//     const entries = [];

//     purchaseOrders
//       .filter((po) => matchesLedgerDateFilter(po.receivedAt || po.createdAt))
//       .forEach((po) => {
//         const invoiceNo =
//           po.poNumber ||
//           po.invoiceNumber ||
//           po.indentId?.indentNo ||
//           `PO-${po._id.slice(-4).toUpperCase()}`;

//         const poDate = po.receivedAt || po.createdAt;
//         const poTotalAmount = Number(po.totalAmount || 0);
//         const poPaidAmount = Number(po.paidAmount || 0);
//         const poBalanceAmount =
//           po.balanceAmount !== undefined && po.balanceAmount !== null
//             ? Math.max(0, Number(po.balanceAmount))
//             : Math.max(0, poTotalAmount - poPaidAmount);

//         const defaultSupplierId = String(
//           po.supplierId?._id || po.supplierId || ""
//         );
//         const defaultSupplierName =
//           po.supplierId?.name ||
//           suppliers.find((s) => String(s._id) === defaultSupplierId)?.name ||
//           "Unassigned Supplier";

//         const supplierSummaries = po.supplierPaymentSummary || [];

//         // Group items by supplier
//         const supplierGroups = new Map();

//         // Seed groups from supplierPaymentSummary so suppliers with payment records always appear
//         supplierSummaries.forEach((summary) => {
//           const sId = String(summary.supplierId || "");
//           if (!sId) return;
//           const matchedSupplier = suppliers.find((s) => String(s._id) === sId);
//           supplierGroups.set(sId, {
//             supplierId: sId,
//             supplierName:
//               summary.supplierName ||
//               matchedSupplier?.name ||
//               "Unknown Supplier",
//             summary,
//             items: [],
//           });
//         });

//         // Bucket each PO item under its assigned supplier
//         (po.items || []).forEach((item, idx) => {
//           const sId = item.stockItemId?._id || item.stockItemId;
//           const details = getStockDetails(sId);

//           const itemSupplierId = String(
//             item.supplierId?._id ||
//               item.supplierId ||
//               defaultSupplierId ||
//               "unassigned"
//           );

//           const matchedSupplier = suppliers.find(
//             (s) => String(s._id) === itemSupplierId
//           );

//           const itemSupplierName =
//             item.supplierId?.name ||
//             matchedSupplier?.name ||
//             (itemSupplierId === defaultSupplierId
//               ? defaultSupplierName
//               : "Unassigned Supplier");

//           const qty =
//             Number(item.orderedQty || 0) ||
//             (item.godownQuantities || []).reduce(
//               (sum, entry) => sum + Number(entry.approvedQty || 0),
//               0
//             );
//           const unitPrice = Number(item.unitPrice || 0);
//           const amount =
//             item.amount !== undefined && item.amount !== null
//               ? Number(item.amount)
//               : qty * unitPrice;

//           if (!supplierGroups.has(itemSupplierId)) {
//             supplierGroups.set(itemSupplierId, {
//               supplierId: itemSupplierId === "unassigned" ? "" : itemSupplierId,
//               supplierName: itemSupplierName,
//               summary: null,
//               items: [],
//             });
//           }

//           supplierGroups.get(itemSupplierId).items.push({
//             key: item._id || `${po._id}-${itemSupplierId}-item-${idx}`,
//             productName: item.stockItemId?.name || details.name,
//             unit: details.unit,
//             supplierName: itemSupplierName,
//             quantity: qty,
//             unitPrice,
//             amount,
//           });
//         });

//         // Fallback if a PO has no items and no supplierPaymentSummary
//         if (supplierGroups.size === 0) {
//           supplierGroups.set(defaultSupplierId || "unassigned", {
//             supplierId: defaultSupplierId,
//             supplierName: defaultSupplierName,
//             summary: null,
//             items: [],
//           });
//         }

//         const isSingleSupplier = supplierGroups.size === 1;

//         supplierGroups.forEach((group, groupKey) => {
//           const itemsSubtotal = group.items.reduce(
//             (sum, it) => sum + Number(it.amount || 0),
//             0
//           );

//           const totalAmount =
//             group.summary?.poAmount !== undefined && group.summary?.poAmount !== null
//               ? Number(group.summary.poAmount)
//               : isSingleSupplier
//               ? poTotalAmount
//               : itemsSubtotal;

//           const paidAmount =
//             group.summary?.paidAmount !== undefined && group.summary?.paidAmount !== null
//               ? Number(group.summary.paidAmount)
//               : isSingleSupplier
//               ? poPaidAmount
//               : 0;

//           const balanceAmount =
//             group.summary?.balanceAmount !== undefined && group.summary?.balanceAmount !== null
//               ? Math.max(0, Number(group.summary.balanceAmount))
//               : isSingleSupplier
//               ? poBalanceAmount
//               : Math.max(0, totalAmount - paidAmount);

//           entries.push({
//             poKey: `${po._id}::${groupKey}`,
//             purchaseOrderId: String(po._id),
//             indentNo: invoiceNo,
//             date: poDate,
//             supplierId: group.supplierId,
//             supplierName: group.supplierName,
//             totalAmount,
//             paidAmount,
//             balanceAmount,
//             items: group.items,
//             isMultiSupplierPO: supplierGroups.size > 1,
//           });
//         });
//       });

//     return entries
//       .filter((entry) => {
//         if (
//           selectedLedgerSupplier?._id &&
//           String(entry.supplierId) !== String(selectedLedgerSupplier._id)
//         ) {
//           return false;
//         }
//         if (!term) return true;
//         return (
//           entry.indentNo.toLowerCase().includes(term) ||
//           entry.supplierName.toLowerCase().includes(term) ||
//           entry.items.some((it) => it.productName.toLowerCase().includes(term))
//         );
//       })
//       .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
//   }, [
//     purchaseOrders,
//     matchesLedgerDateFilter,
//     selectedLedgerSupplier,
//     searchTerm,
//     suppliers,
//     getStockDetails,
//   ]);

//   // ==========================================
//   // GENERATED BILL REGISTER. Previous prices are compared for the same supplier and product.
//   // ==========================================
//   const allVendorBills = useMemo(() => {
//     const term = searchTerm.trim().toLowerCase();
//     const priceHistory = new Map();
//     const vendors = new Map();
//     const orderedPOs = [...purchaseOrders].sort((a, b) => new Date(a.receivedAt || a.createdAt || 0) - new Date(b.receivedAt || b.createdAt || 0));

//     orderedPOs.forEach((po) => {
//       const poBills = Array.isArray(po.generatedBills) ? po.generatedBills : [];
//       poBills.forEach((generatedBill, billIndex) => {
//         const vendorGroups = new Map();
//         (generatedBill.items || []).forEach((billItem, itemIndex) => {
//           const stockItemId = String(billItem.stockItemId?._id || billItem.stockItemId || "");
//           const poItem = (po.items || []).find((row) => String(row.stockItemId?._id || row.stockItemId) === stockItemId);
//           const supplierId = String(billItem.supplierId?._id || billItem.supplierId || poItem?.supplierId?._id || poItem?.supplierId || po.supplierId?._id || po.supplierId || "unassigned");
//           const supplier = suppliers.find((entry) => String(entry._id) === supplierId);
//           const vendorName = billItem.supplierId?.name || poItem?.supplierId?.name || supplier?.name || po.supplierId?.name || "Unassigned Supplier";
//           const details = getStockDetails(stockItemId);
//           const quantity = Number(billItem.orderedQty || 0);
//           const unitPrice = Number(billItem.unitPrice || 0);
//           const amount = Number(billItem.amount ?? quantity * unitPrice);
//           // Compare against the most recent purchase of this stock item from ANY supplier.
//           // Keep vendorName in the history entry so the previous supplier is visible in the register.
//           const priceHistoryKey = stockItemId;
//           const previous = priceHistory.get(priceHistoryKey) || null;
//           if (!vendorGroups.has(supplierId)) vendorGroups.set(supplierId, { supplierId, vendorName, items: [], total: 0 });
//           vendorGroups.get(supplierId).items.push({ key: `${po._id}-${billIndex}-${itemIndex}`, stockItemId, productName: billItem.stockItemId?.name || details.name, quantity, unit: details.unit, unitPrice, amount, oldPrice: previous?.unitPrice ?? null, oldVendorName: previous?.vendorName || "", priceChange: !previous ? "new" : unitPrice > previous.unitPrice ? "up" : unitPrice < previous.unitPrice ? "down" : "same" });
//           vendorGroups.get(supplierId).total += amount;
//           priceHistory.set(priceHistoryKey, { unitPrice, vendorName });
//         });

//         vendorGroups.forEach((group) => {
//           const vendorKey = group.supplierId || "unassigned";
//           if (!vendors.has(vendorKey)) vendors.set(vendorKey, { supplierId: group.supplierId, vendorName: group.vendorName, bills: [], total: 0, paid: 0, balance: 0 });
//           const vendor = vendors.get(vendorKey);
//           const supplierSummary = (po.supplierPaymentSummary || []).find((row) => String(row.supplierId || "") === String(group.supplierId || ""));
//           const supplierPoAmount = Number(supplierSummary?.poAmount || group.total);
//           const supplierPaid = Number(supplierSummary?.paidAmount || 0);
//           const allocatedPaid = supplierPoAmount > 0 ? Math.min(group.total, supplierPaid * (group.total / supplierPoAmount)) : 0;
//           const balance = Math.max(0, group.total - allocatedPaid);
//           vendor.bills.push({ key: `${po._id}-${generatedBill._id || billIndex}-${vendorKey}`, purchaseOrderId: String(po._id), supplierId: group.supplierId, supplierName: group.vendorName, invoiceNumber: generatedBill.billNumber, date: generatedBill.generatedAt || po.receivedAt || po.createdAt, items: group.items, total: group.total, paid: allocatedPaid, balance, paymentStatus: balance <= 0.005 ? "Paid" : allocatedPaid > 0.005 ? "Partially Paid" : "Unpaid" });
//           vendor.total += group.total; vendor.paid += allocatedPaid; vendor.balance += balance;
//         });
//       });
//     });

//     return [...vendors.values()].map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => {
//       const date = bill.date ? new Date(bill.date) : null;
//       if (billDateFilter !== "all") {
//         if (!date || Number.isNaN(date.getTime())) return false;
//         const now = new Date(); const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
//         if (billDateFilter === "day" && (date < startToday || date > endToday)) return false;
//         if (billDateFilter === "week") { const start = new Date(startToday); start.setDate(start.getDate() - ((now.getDay() + 6) % 7)); if (date < start || date > endToday) return false; }
//         if (billDateFilter === "month" && (date < new Date(now.getFullYear(), now.getMonth(), 1) || date > endToday)) return false;
//         if (billDateFilter === "custom") { if (billCustomFrom) { const [y,m,d] = billCustomFrom.split("-").map(Number); if (date < new Date(y,m-1,d)) return false; } if (billCustomTo) { const [y,m,d] = billCustomTo.split("-").map(Number); if (date > new Date(y,m-1,d,23,59,59,999)) return false; } }
//       }
//       return !term || String(bill.invoiceNumber || "").toLowerCase().includes(term) || vendor.vendorName.toLowerCase().includes(term) || bill.items.some((line) => line.productName.toLowerCase().includes(term));
//     }) })).map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum,bill)=>sum+bill.total,0), paid: vendor.bills.reduce((sum,bill)=>sum+bill.paid,0), balance: vendor.bills.reduce((sum,bill)=>sum+bill.balance,0) })).filter((vendor)=>vendor.bills.length).sort((a,b)=>a.vendorName.localeCompare(b.vendorName));
//   }, [purchaseOrders, suppliers, searchTerm, getStockDetails, billDateFilter, billCustomFrom, billCustomTo]);

//   // Bills contains only invoices with no recorded payment; Payments contains partially-paid and fully-paid invoices.
//   const vendorBills = useMemo(
//     () => allVendorBills.map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => bill.paid <= 0.005) }))
//       .map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum, bill) => sum + bill.total, 0), paid: vendor.bills.reduce((sum, bill) => sum + bill.paid, 0), balance: vendor.bills.reduce((sum, bill) => sum + bill.balance, 0) }))
//       .filter((vendor) => vendor.bills.length),
//     [allVendorBills]
//   );
//   const paymentBills = useMemo(
//     () => allVendorBills.map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => bill.paid > 0.005) }))
//       .map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum, bill) => sum + bill.total, 0), paid: vendor.bills.reduce((sum, bill) => sum + bill.paid, 0), balance: vendor.bills.reduce((sum, bill) => sum + bill.balance, 0) }))
//       .filter((vendor) => vendor.bills.length),
//     [allVendorBills]
//   );
//   const displayedBills = view === "payments" ? paymentBills : vendorBills;
//   const billsGrandTotal = useMemo(
//     () => displayedBills.reduce((sum, vendor) => sum + vendor.total, 0),
//     [displayedBills]
//   );

//   const exportVendorBillsToExcel = () => {
//     const rows = [];
//     displayedBills.forEach((vendor) => {
//       vendor.bills.forEach((bill) => {
//         (bill.items || []).forEach((line) => {
//           rows.push({
//             "Vendor Name": vendor.vendorName,
//             "Bill Number": bill.invoiceNumber,
//             "Bill Date": bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : "",
//             "Item": line.productName,
//             "Quantity": line.quantity,
//             "Unit": line.unit || "",
//             "Price": line.unitPrice,
//             "Total": line.amount,
//             "Payment Status": bill.paymentStatus,
//             "Bill Amount": bill.total,
//             "Amount Paid": bill.paid,
//             "Balance Due": bill.balance,
//             "Price Change": line.priceChange === "up" ? "UP" : line.priceChange === "down" ? "DOWN" : line.priceChange === "same" ? "SAME" : "NEW",
//             "Old Price": line.oldPrice === null ? "" : line.oldPrice,
//           });
//         });
//       });
//       rows.push({ "Vendor Name": vendor.vendorName, "Item": "VENDOR TOTAL", "Bill Amount": vendor.total, "Amount Paid": vendor.paid, "Balance Due": vendor.balance });
//     });
//     rows.push({ "Vendor Name": "", "Item": "GRAND TOTAL", "Bill Amount": billsGrandTotal, "Amount Paid": displayedBills.reduce((sum, vendor) => sum + vendor.paid, 0), "Balance Due": displayedBills.reduce((sum, vendor) => sum + vendor.balance, 0) });
//     const worksheet = XLSX.utils.json_to_sheet(rows);
//     worksheet["!cols"] = [
//       { wch: 24 }, { wch: 18 }, { wch: 14 }, { wch: 28 }, { wch: 12 },
//       { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
//     ];
//     const workbook = XLSX.utils.book_new();
//     XLSX.utils.book_append_sheet(workbook, worksheet, view === "payments" ? "Vendor Payments" : "Unpaid Bills");
//     XLSX.writeFile(workbook, `${view === "payments" ? "Vendor_Payments" : "Unpaid_Bills"}_${new Date().toISOString().slice(0, 10)}.xlsx`);
//   };

//   const paymentLabelStyle = {
//     display: "block",
//     marginBottom: "8px",
//     fontSize: "14px",
//     fontWeight: "700",
//     color: "#334155",
//   };

//   const paymentInputStyle = {
//     width: "100%",
//     boxSizing: "border-box",
//     padding: "12px 14px",
//     border: "1px solid #cbd5e1",
//     borderRadius: "10px",
//     background: "#f8fafc",
//     color: "#0f172a",
//     fontSize: "14px",
//     outline: "none",
//   };

//   const getPOItemSupplierKey = (item) => String(
//     item?.supplierId?._id || item?.supplierId ||
//     activePO?.supplierId?._id || activePO?.supplierId || "unassigned"
//   );

//   const openBillGenerator = () => {
//     if (!activePO) return;
//     const billedIds = new Set((activePO.generatedBills || []).flatMap((bill) => (bill.items || []).map((item) => String(item.stockItemId?._id || item.stockItemId))));
//     const remainingItems = (activePO.items || []).filter((item) => !billedIds.has(String(item.stockItemId?._id || item.stockItemId)));
//     const remainingSupplierKeys = [...new Set(remainingItems.map(getPOItemSupplierKey))];
//     // Preselect all remaining items only when they belong to one vendor.
//     // For multi-vendor POs, let the user select one vendor's items for each bill.
//     setSelectedBillItemIds(remainingSupplierKeys.length === 1
//       ? remainingItems.map((item) => String(item.stockItemId?._id || item.stockItemId))
//       : []);
//     setBillNumberDraft("");
//     setShowBillGenerator(true);
//   };

//   const generateSelectedBill = async () => {
//     if (!activePO || !billNumberDraft.trim() || !selectedBillItemIds.length) return showToast("Enter a bill number and select at least one stock item.", "error");
//     const selectedSupplierKeys = new Set((activePO.items || [])
//       .filter((item) => selectedBillItemIds.includes(String(item.stockItemId?._id || item.stockItemId)))
//       .map(getPOItemSupplierKey));
//     if (selectedSupplierKeys.size > 1) {
//       return showToast("Generate one vendor bill at a time. Select stock items from only one supplier.", "error");
//     }
//     try {
//       setSavingBill(true);
//       await api.post(`/procurement/purchase-orders/${activePO._id}/generate-bill`, { billNumber: billNumberDraft.trim(), stockItemIds: selectedBillItemIds });
//       showToast("Bill generated successfully.", "success");
//       setShowBillGenerator(false);
//       await load();
//     } catch (error) { showToast(error.response?.data?.message || "Failed to generate bill.", "error"); }
//     finally { setSavingBill(false); }
//   };

//   return (
//     <div style={{ minHeight: '100vh', height: view === 'bills' ? 'auto' : '100vh', background: '#f1f5f9', display: 'flex', flexDirection: 'column', fontFamily: "'Inter', sans-serif" }}>
      
//       {/* Header */}
//       <div style={{ padding: '20px 32px', background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//         <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
//           <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
//             Purchase <span style={{ color: '#6366f1' }}>Orders</span>
//           </h1>
//           <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
//             <button
//               onClick={() => setView("history")}
//               style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer', background: view === 'history' ? '#fff' : 'transparent', color: view === 'history' ? '#6366f1' : '#64748b', boxShadow: view === 'history' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none' }}>
//               <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><History size={14}/> History</div>
//             </button>
//             <button
//               onClick={() => setView("create")}
//               style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer', background: view === 'create' ? '#fff' : 'transparent', color: view === 'create' ? '#6366f1' : '#64748b', boxShadow: view === 'create' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none' }}>
//               <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><PackageCheck size={14}/> Intake</div>
//             </button>
//             <button
//               onClick={() => setView("suppliers")}
//               style={{
//                 padding: "8px 16px",
//                 borderRadius: "10px",
//                 border: "none",
//                 fontSize: "12px",
//                 fontWeight: "700",
//                 cursor: "pointer",
//                 background: view === "suppliers" ? "#fff" : "transparent",
//                 color: view === "suppliers" ? "#6366f1" : "#64748b",
//                 boxShadow: view === "suppliers" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
//               }}
//             >
//               <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
//                 <Truck size={14} /> Suppliers
//               </div>
//             </button>
//             <button
//               onClick={() => {
//                 setView("ledgers");
//                 setSelectedBulkPOs({});
//               }}
//               style={{
//                 padding: "8px 16px",
//                 borderRadius: "10px",
//                 border: "none",
//                 fontSize: "12px",
//                 fontWeight: "700",
//                 cursor: "pointer",
//                 background: view === "ledgers" ? "#fff" : "transparent",
//                 color: view === "ledgers" ? "#6366f1" : "#64748b",
//                 boxShadow: view === "ledgers" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
//               }}
//             >
//               <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
//                 <BookOpen size={14} /> Ledgers
//               </div>
//             </button>
//             <button
//               onClick={() => setView("bills")}
//               style={{
//                 padding: "8px 16px",
//                 borderRadius: "10px",
//                 border: "none",
//                 fontSize: "12px",
//                 fontWeight: "700",
//                 cursor: "pointer",
//                 background: view === "bills" ? "#fff" : "transparent",
//                 color: view === "bills" ? "#6366f1" : "#64748b",
//                 boxShadow: view === "bills" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
//               }}
//             >
//               <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
//                 <FileText size={14} /> Bills
//               </div>
//             </button>
//             <button
//               onClick={() => setView("payments")}
//               style={{ padding: "8px 16px", borderRadius: "10px", border: "none", fontSize: "12px", fontWeight: "700", cursor: "pointer", background: view === "payments" ? "#fff" : "transparent", color: view === "payments" ? "#6366f1" : "#64748b", boxShadow: view === "payments" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none" }}
//             >
//               <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><CheckCircle2 size={14} /> Payments</div>
//             </button>
//           </div>
//         </div>

//         <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
//           <Search size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
//           <input
//             type="text"
//             placeholder={
//               view === "history"
//                 ? "Search POs..."
//                 : view === "suppliers"
//                 ? "Search suppliers..."
//                 : view === "ledgers"
//                 ? "Search invoice, supplier, item..."
//                 : view === "bills" || view === "payments"
//                 ? "Search bill, vendor, item..."
//                 : "Search..."
//             }
//             value={searchTerm}
//             onChange={(e) => setSearchTerm(e.target.value)}
//             style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px 10px 36px', fontSize: '13px', width: '240px', outline: 'none' }}
//           />
//         </div>
//       </div>

//       <div style={{ display: 'flex', flex: 1, overflow: view === 'bills' || view === 'payments' ? 'visible' : 'hidden', padding: '24px', gap: '24px' }}>
        
//         {view === "history" ? (
//           <>
//             <div style={{ width: '380px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
//               <div style={{ fontSize: '11px', fontWeight: '900', color: '#64748b', paddingLeft: '8px' }}>COMPLETED ORDERS ({filteredPOs.length})</div>
//               <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
//                 {filteredPOs.map(po => (
//                   <div
//                     key={po._id}
//                     onClick={() =>
//                       setSelectedPoId((prev) => (prev === po._id ? null : po._id))
//                     }
//                     style={{
//                       padding: '16px', borderRadius: '16px', cursor: 'pointer',
//                       background: selectedPoId === po._id ? '#fff' : (() => { const total = (po.items || []).length; const billed = new Set((po.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))).size; return billed === 0 ? '#fef2f2' : billed >= total ? '#f0fdf4' : '#faf5ff'; })(),
//                       border: `1px solid ${(() => { const total = (po.items || []).length; const billed = new Set((po.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))).size; return billed === 0 ? '#ef4444' : billed >= total ? '#16a34a' : '#9333ea'; })()}`,
//                       boxShadow: selectedPoId === po._id ? '0 10px 15px -3px rgba(99, 102, 241, 0.1)' : 'none',
//                     }}
//                   >
//                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//                       <div style={{ fontWeight: '700', color: selectedPoId === po._id ? '#6366f1' : '#1e293b' }}>
//                         {po.poNumber || po.invoiceNumber || `PO-${po._id.slice(-4).toUpperCase()}`}
//                       </div>
//                       <div style={{ fontSize: '11px', fontWeight: '600', color: '#94a3b8' }}>
//                         {new Date(po.receivedAt).toLocaleDateString()}
//                       </div>
//                     </div>
//                     <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
//                       ₹{po.totalAmount?.toLocaleString()} • {po.items?.length || 0} Items
//                     </div>
//                     {(() => { const total = (po.items || []).length; const billed = new Set((po.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))).size; const complete = total > 0 && billed >= total; return <div style={{ marginTop: 7, fontSize: 10, fontWeight: 900, color: billed === 0 ? '#b91c1c' : complete ? '#15803d' : '#7e22ce' }}>{billed === 0 ? 'NO BILL GENERATED' : complete ? 'ALL ITEMS BILLED' : `PARTIALLY BILLED • ${billed}/${total} ITEMS`}</div>; })()}

//                     {/* PURCHASE ORDER PAYMENT SUMMARY */}
//                     {selectedPoId === po._id && (
//                       <div
//                         onClick={(e) => e.stopPropagation()}
//                         style={{
//                           marginTop: "12px",
//                           padding: "12px",
//                           background: "#f8fafc",
//                           borderRadius: "10px",
//                           border: "1px solid #e2e8f0",
//                         }}
//                       >
//                         <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
//                           PAYMENT SUMMARY
//                         </div>

//                         <div style={{ fontSize: "12px", marginTop: "6px" }}>
//                           Total: <strong>₹{Number(po.totalAmount || 0).toLocaleString("en-IN")}</strong>
//                         </div>

//                         <div style={{ fontSize: "12px", color: "#059669", marginTop: "3px" }}>
//                           Paid: <strong>₹{Number(po.paidAmount || 0).toLocaleString("en-IN")}</strong>
//                         </div>

//                         <div style={{ fontSize: "12px", color: "#dc2626", marginTop: "3px" }}>
//                           Balance: <strong>₹{Number(po.balanceAmount || 0).toLocaleString("en-IN")}</strong>
//                         </div>

//                         {(po.supplierPaymentSummary || []).map((summary) => (
//                           <div
//                             key={summary.supplierId}
//                             style={{
//                               marginTop: "10px",
//                               paddingTop: "10px",
//                               borderTop: "1px solid #e2e8f0",
//                             }}
//                           >
//                             <div style={{ fontSize: "11px", fontWeight: "800", color: "#334155" }}>
//                               {summary.supplierName}
//                             </div>

//                             <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
//                               PO: ₹{Number(summary.poAmount || 0).toLocaleString("en-IN")}
//                               {" • "}
//                               Paid: ₹{Number(summary.paidAmount || 0).toLocaleString("en-IN")}
//                             </div>

//                             <div style={{ fontSize: "11px", color: "#dc2626", marginTop: "3px" }}>
//                               Balance: ₹{Number(summary.balanceAmount || 0).toLocaleString("en-IN")}
//                             </div>

//                             <button
//                               type="button"
//                               disabled={Number(summary.balanceAmount || 0) <= 0}
//                               onClick={(e) => {
//                                 e.stopPropagation();
//                                 openPoPaymentForm(summary, po._id);
//                               }}
//                               style={{
//                                 marginTop: "7px",
//                                 padding: "7px 12px",
//                                 border: "none",
//                                 borderRadius: "7px",
//                                 background:
//                                   Number(summary.balanceAmount || 0) > 0
//                                     ? "#059669"
//                                     : "#cbd5e1",
//                                 color: "#fff",
//                                 fontSize: "10px",
//                                 fontWeight: "800",
//                                 cursor:
//                                   Number(summary.balanceAmount || 0) > 0
//                                     ? "pointer"
//                                     : "not-allowed",
//                               }}
//                             >
//                               {Number(summary.balanceAmount || 0) > 0
//                                 ? "Record Payment"
//                                 : "Fully Paid"}
//                             </button>
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 ))}
//               </div>
//             </div>

//             <div style={{ flex: 1, background: '#fff', borderRadius: '24px', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
//               {activePO ? (
//                 <>
//                   <div
//                     style={{
//                       padding: "24px 32px",
//                       borderBottom: "1px solid #f1f5f9",
//                       display: "flex",
//                       flexDirection: "column",
//                       gap: "20px",
//                     }}
//                   >
//                     <div style={{ display: "flex", justifyContent: "flex-end" }}>
//                       <button type="button" onClick={openBillGenerator} style={{ padding: "9px 14px", border: "none", borderRadius: "8px", background: "#4f46e5", color: "#fff", fontWeight: 800, cursor: "pointer" }}>Generate Bill ({(activePO.items || []).length - new Set((activePO.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))).size} remaining)</button>
//                     </div>
//                     {/* DATE AND TOTAL VALUATION */}
//                     <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
//                       <div>
//                         {isEditingPO ? (
//                           <div style={{ marginBottom: "8px" }}>
//                             <label
//                               style={{
//                                 display: "block",
//                                 fontSize: "10px",
//                                 fontWeight: "900",
//                                 color: "#6366f1",
//                                 marginBottom: "4px",
//                               }}
//                             >
//                               EDIT PO NUMBER *
//                             </label>
//                             <input
//                               type="text"
//                               value={editPoNumber}
//                               onChange={(e) => setEditPoNumber(e.target.value)}
//                               placeholder="Enter PO number"
//                               style={{
//                                 padding: "8px 12px",
//                                 borderRadius: "8px",
//                                 border: "2px solid #6366f1",
//                                 fontSize: "13px",
//                                 fontWeight: "800",
//                                 color: "#0f172a",
//                                 outline: "none",
//                                 minWidth: "220px",
//                               }}
//                             />
//                           </div>
//                         ) : (
//                           <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
//                             <div style={{ fontSize: "10px", fontWeight: "900", color: "#6366f1" }}>
//                               PO NUMBER: {activePO.poNumber || activePO.invoiceNumber || activePO.indentId?.indentNo || "N/A"}
//                             </div>
//                             <button
//                               type="button"
//                               onClick={startEditingPO}
//                               style={{
//                                 display: "inline-flex",
//                                 alignItems: "center",
//                                 gap: "4px",
//                                 padding: "4px 10px",
//                                 borderRadius: "6px",
//                                 border: "1px solid #c7d2fe",
//                                 background: "#eef2ff",
//                                 color: "#4338ca",
//                                 fontSize: "10px",
//                                 fontWeight: "800",
//                                 cursor: "pointer",
//                               }}
//                             >
//                               <Pencil size={11} /> Edit PO Number / Prices
//                             </button>
//                           </div>
//                         )}

//                         <div style={{ fontSize: "18px", fontWeight: "800", color: "#0f172a" }}>
//                           {new Date(activePO.receivedAt || activePO.createdAt).toLocaleDateString("en-GB", {
//                             day: "2-digit",
//                             month: "long",
//                             year: "numeric",
//                           })}
//                         </div>

//                         <div
//                           style={{
//                             fontSize: "12px",
//                             color: "#64748b",
//                             marginTop: "8px",
//                           }}
//                         >
//                           Supplier:{" "}
//                           <strong style={{ color: "#334155" }}>
//                             {activePO.supplierId?.name || "Product-wise suppliers"}
//                           </strong>
//                         </div>
//                       </div>

//                       <div style={{
//                         padding: "14px 20px",
//                         background: "#eef2ff",
//                         borderRadius: "14px",
//                         minWidth: "170px",
//                         textAlign: "right",
//                       }}>
//                         <div style={{ display: "flex", gap: "12px", alignItems: "stretch" }}>
//                           <div
//                             style={{
//                               padding: "14px 20px",
//                               background: "#eef2ff",
//                               borderRadius: "14px",
//                               minWidth: "170px",
//                               textAlign: "right",
//                             }}
//                           >
//                             <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
//                               TOTAL VALUATION
//                             </div>
//                             <div style={{ fontSize: "20px", fontWeight: "900", color: "#3730a3" }}>
//                               ₹{Number(activePO.totalAmount || 0).toLocaleString("en-IN", {
//                                 maximumFractionDigits: 2,
//                               })}
//                             </div>
//                           </div>

//                           <div
//                             style={{
//                               padding: "14px 20px",
//                               background: isTotalReceivedMatching ? "#dcfce7" : "#fee2e2",
//                               borderRadius: "14px",
//                               minWidth: "170px",
//                               textAlign: "right",
//                             }}
//                           >
//                             <div
//                               style={{
//                                 fontSize: "10px",
//                                 fontWeight: "900",
//                                 color: isTotalReceivedMatching ? "#15803d" : "#dc2626",
//                               }}
//                             >
//                               TOTAL RECEIVED
//                             </div>

//                             <div
//                               style={{
//                                 fontSize: "20px",
//                                 fontWeight: "900",
//                                 color: isTotalReceivedMatching ? "#15803d" : "#dc2626",
//                               }}
//                             >
//                               ₹{totalReceivedAmount.toLocaleString("en-IN", {
//                                 maximumFractionDigits: 2,
//                               })}
//                             </div>

//                             <div style={{ fontSize: "10px", marginTop: "4px" }}>
//                               {isTotalReceivedMatching
//                                 ? "Received successfully"
//                                 : "Receipt pending"}
//                             </div>
//                           </div>
//                         </div>
//                       </div>
//                     </div>

//                     {/* GODOWN-WISE VALUATION */}
//                     {historyGodownValuations.length > 0 && (
//                       <div>
//                         <div style={{
//                           fontSize: "10px",
//                           fontWeight: "900",
//                           color: "#64748b",
//                           marginBottom: "10px",
//                         }}>
//                           GODOWN-WISE VALUATION
//                         </div>

//                         <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
//                           {historyGodownValuations.map((godown) => (
//                             <div
//                               key={godown.id}
//                               style={{
//                                 padding: "10px 16px",
//                                 background: "#f8fafc",
//                                 border: "1px solid #e2e8f0",
//                                 borderRadius: "10px",
//                                 minWidth: "165px",
//                               }}
//                             >
//                               <div style={{ fontSize: "11px", fontWeight: "800", color: "#475569" }}>
//                                 {godown.name}
//                               </div>

//                               <div
//                                 style={{
//                                   fontSize: "13px",
//                                   fontWeight: "900",
//                                   color: "#2563eb",
//                                   marginTop: "6px",
//                                 }}
//                               >
//                                 Intake: ₹
//                                 {godown.intakeAmount.toLocaleString("en-IN", {
//                                   maximumFractionDigits: 2,
//                                 })}
//                               </div>

//                               <div
//                                 style={{
//                                   fontSize: "18px",
//                                   fontWeight: "900",
//                                   color:
//                                     Math.abs(godown.receivedAmount - godown.intakeAmount) < 0.01
//                                       ? "#15803d"
//                                       : "#dc2626",
//                                 }}
//                               >
//                                 Received: ₹
//                                 {godown.receivedAmount.toLocaleString("en-IN", {
//                                   maximumFractionDigits: 2,
//                                 })}
//                               </div>
//                             </div>
//                           ))}
//                         </div>
//                       </div>
//                     )}
//                   </div>

//                   <div style={{ flex: 1, padding: '0 40px', overflowY: 'auto' }}>
//                     <table style={{
//                       width: "100%",
//                       tableLayout: "fixed",
//                       borderCollapse: "collapse"
//                     }}>
//                       <thead>
//                         <tr style={{ textAlign: "left", background: "#f8fafc" }}>
//                           <th style={{ padding: "16px 12px", fontSize: "11px", color: "#64748b" }}>
//                             PRODUCT
//                           </th>

//                           <th style={{ padding: "16px 12px", fontSize: "11px", color: "#64748b" }}>
//                             GROUP
//                           </th>

//                           {historyGodowns.map((godown) => (
//                             <th
//                               key={godown.id}
//                               style={{
//                                 padding: "16px 12px",
//                                 fontSize: "11px",
//                                 color: "#6366f1",
//                                 textAlign: "center",
//                                 width: "auto"
//                               }}
//                             >
//                               {godown.name}
//                             </th>
//                           ))}

//                           <th style={{ padding: "16px 12px", fontSize: "11px", color: "#64748b", textAlign: "right" }}>
//                             SUBTOTAL
//                           </th>
//                         </tr>
//                       </thead>

//                       <tbody>
//                         {(activePO.items || []).map((item, idx) => {
//                           const sId = String(item.stockItemId?._id || item.stockItemId || idx);
//                           const details = getStockDetails(item.stockItemId?._id || item.stockItemId);

//                           const effectiveUnitPrice = isEditingPO
//                             ? Number(editPoPrices[sId] ?? item.unitPrice ?? 0)
//                             : Number(item.unitPrice || 0);

//                           const totalApprovedQty = (item.godownQuantities || []).reduce(
//                             (sum, entry) => sum + Number(entry.approvedQty || 0),
//                             0
//                           );

//                           const rowSubtotal = totalApprovedQty * effectiveUnitPrice;

//                           return (
//                             <tr key={item._id || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
//                               <td style={{ padding: "16px 12px" }}>
//                                 <div style={{ fontWeight: "800", color: "#1e293b" }}>
//                                   {details.name}
//                                 </div>

//                                 {isEditingPO ? (
//                                   <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "6px" }}>
//                                     <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>
//                                       Rate: ₹
//                                     </span>
//                                     <input
//                                       type="number"
//                                       min="0"
//                                       step="0.01"
//                                       value={editPoPrices[sId] ?? item.unitPrice}
//                                       onChange={(e) =>
//                                         setEditPoPrices((prev) => ({
//                                           ...prev,
//                                           [sId]: e.target.value === "" ? "" : Math.max(0, Number(e.target.value) || 0),
//                                         }))
//                                       }
//                                       style={{
//                                         width: "80px",
//                                         padding: "5px 8px",
//                                         borderRadius: "6px",
//                                         border: "2px solid #6366f1",
//                                         fontSize: "12px",
//                                         fontWeight: "800",
//                                         color: "#059669",
//                                         outline: "none",
//                                       }}
//                                     />
//                                     <span style={{ fontSize: "11px", color: "#94a3b8" }}>
//                                       / {details.unit}
//                                     </span>
//                                   </div>
//                                 ) : (
//                                   <div style={{ fontSize: "11px", color: "#94a3b8" }}>
//                                     Rate: ₹{item.unitPrice} / {details.unit}
//                                   </div>
//                                 )}
//                               </td>

//                               <td style={{ padding: "16px 12px" }}>
//                                 <span
//                                   style={{
//                                     background: "#eff6ff",
//                                     color: "#3b82f6",
//                                     padding: "4px 8px",
//                                     borderRadius: "6px",
//                                     fontSize: "10px",
//                                     fontWeight: "700",
//                                   }}
//                                 >
//                                   {details.group}
//                                 </span>
//                               </td>

//                               {historyGodowns.map((godown) => {
//                                 const allocation = (item.godownQuantities || []).find(
//                                   (entry) =>
//                                     String(entry.godownId?._id || entry.godownId) === godown.id
//                                 );

//                                 const intakeQty = Number(allocation?.approvedQty || 0);
//                                 const receivedQty = Number(allocation?.receivedQty || 0);
//                                 const isMatching = Math.abs(receivedQty - intakeQty) < 0.000001;

//                                 return (
//                                   <td
//                                     key={godown.id}
//                                     style={{
//                                       padding: "12px",
//                                       textAlign: "center",
//                                       background: "#fafbff",
//                                     }}
//                                   >
//                                     <div
//                                       style={{
//                                         background: "#dbeafe",
//                                         color: "#1d4ed8",
//                                         padding: "5px 2px",
//                                         fontSize: "10px",
//                                         whiteSpace: "nowrap",
//                                         borderRadius: "6px",
//                                         fontWeight: "800",
//                                       }}
//                                     >
//                                       Intake: {intakeQty} {details.unit}
//                                     </div>

//                                     <div
//                                       style={{
//                                         background: isMatching ? "#dcfce7" : "#fee2e2",
//                                         color: isMatching ? "#15803d" : "#dc2626",
//                                         padding: "5px 2px",
//                                         fontSize: "10px",
//                                         whiteSpace: "nowrap",
//                                         borderRadius: "6px",
//                                         fontWeight: "800",
//                                         marginTop: "5px",
//                                       }}
//                                     >
//                                       Received: {receivedQty} {details.unit}
//                                     </div>
//                                   </td>
//                                 );
//                               })}

//                               <td
//                                 style={{
//                                   padding: "16px 12px",
//                                   textAlign: "right",
//                                   fontWeight: "800",
//                                   color: "#6366f1",
//                                 }}
//                               >
//                                 ₹{rowSubtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
//                               </td>
//                             </tr>
//                           );
//                         })}
//                       </tbody>
//                     </table>
//                   </div>

//                   <div style={{ padding: '24px 40px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
//                     {isEditingPO ? (
//                       <>
//                         <button
//                           type="button"
//                           onClick={cancelEditingPO}
//                           disabled={savingPoEdit}
//                           style={{
//                             padding: '12px 20px',
//                             background: '#fff',
//                             color: '#475569',
//                             border: '1px solid #cbd5e1',
//                             borderRadius: '12px',
//                             fontWeight: '800',
//                             cursor: 'pointer',
//                             fontSize: '13px',
//                           }}
//                         >
//                           Cancel
//                         </button>
//                         <button
//                           type="button"
//                           onClick={savePoChanges}
//                           disabled={savingPoEdit}
//                           style={{
//                             display: 'flex',
//                             alignItems: 'center',
//                             gap: '8px',
//                             padding: '12px 24px',
//                             background: '#6366f1',
//                             color: '#fff',
//                             border: 'none',
//                             borderRadius: '12px',
//                             fontWeight: '800',
//                             cursor: savingPoEdit ? 'not-allowed' : 'pointer',
//                             fontSize: '13px',
//                             boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.2)',
//                           }}
//                         >
//                           <CheckCircle2 size={18} /> {savingPoEdit ? "Saving..." : "Save Changes"}
//                         </button>
//                       </>
//                     ) : (
//                       <button 
//                         onClick={downloadExcel}
//                         style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '13px', boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.2)' }}
//                       >
//                         <Download size={18}/> Export Excel (.xlsx)
//                       </button>
//                     )}
//                   </div>
//                 </>
//               ) : (
//                 <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>No records selected</div>
//               )}
//             </div>
//           </>
//         ) : view === "create" ? (
//           /* Intake Creation Area */
//           <div style={{ flex: 1, background: '#fff', borderRadius: '24px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
//             <div
//               style={{
//                 padding: "24px 32px",
//                 borderBottom: "1px solid #f1f5f9",
//                 display: "flex",
//                 flexDirection: "column",
//                 gap: "20px",
//               }}
//             >
//               <div style={{ display: "flex", gap: "24px", alignItems: "flex-start", flexWrap: "wrap" }}>
//                 <div style={{ flex: 1 }}>
//                   <label
//                     style={{
//                       fontSize: "10px",
//                       fontWeight: "900",
//                       color: "#6366f1",
//                       display: "block",
//                       marginBottom: "8px",
//                     }}
//                   >
//                     SELECT PENDING INDENT
//                   </label>

//                   <select
//                     value={selectedIndentId}
//                     onChange={(e) => setSelectedIndentId(e.target.value)}
//                     style={{
//                       width: "100%",
//                       padding: "12px",
//                       borderRadius: "12px",
//                       border: "1px solid #e2e8f0",
//                       background: "#f8fafc",
//                       fontWeight: "700",
//                       outline: "none",
//                     }}
//                   >
//                     <option value="">Choose an indent to process...</option>
//                     {pendingIntakeIndents.map((i) => (
//                       <option key={i._id} value={i._id}>
//                         {i.indentNo} — ₹{Number(i.totalAmount || 0).toLocaleString("en-IN")}
//                       </option>
//                     ))}
//                   </select>
//                 </div>

//                 <div style={{ flex: 1 }}>
//                   <label
//                     style={{
//                       fontSize: "10px",
//                       fontWeight: "900",
//                       color: "#dc2626",
//                       display: "block",
//                       marginBottom: "8px",
//                     }}
//                   >
//                     SELECT SUPPLIER *
//                   </label>

//                   <select
//                     value={selectedSupplierId}
//                     onChange={(e) => handleDefaultSupplierChange(e.target.value)}
//                     style={{
//                       width: "100%",
//                       padding: "12px",
//                       borderRadius: "12px",
//                       border: selectedSupplierId
//                         ? "1px solid #059669"
//                         : "2px solid #dc2626",
//                       background: "#f8fafc",
//                       fontWeight: "700",
//                       outline: "none",
//                     }}
//                   >
//                     <option value="">
//                       -- Select Supplier Before Entering Items --
//                     </option>

//                     {suppliers
//                       .filter((supplier) => supplier.active !== false)
//                       .map((supplier) => (
//                         <option key={supplier._id} value={supplier._id}>
//                           {supplier.name}
//                         </option>
//                       ))}
//                   </select>

//                   <div
//                     style={{
//                       fontSize: "11px",
//                       color: selectedSupplierId ? "#059669" : "#dc2626",
//                       fontWeight: "700",
//                       marginTop: "6px",
//                     }}
//                   >
//                     {selectedSupplierId
//                       ? "Supplier selected. You can now enter quantities and prices."
//                       : "Supplier selection is mandatory before entering quantities or prices."}
//                   </div>
//                 </div>

//                 <div style={{ flex: 1 }}>
//                   <label
//                     style={{
//                       fontSize: "10px",
//                       fontWeight: "900",
//                       color: "#6366f1",
//                       display: "block",
//                       marginBottom: "8px",
//                     }}
//                   >
//                     PO NUMBER
//                   </label>

//                   <input
//                     type="text"
//                     placeholder="e.g., PO-2026/089"
//                     value={poNumber}
//                     onChange={(e) => setPoNumber(e.target.value)}
//                     style={{
//                       width: "100%",
//                       boxSizing: "border-box",
//                       padding: "12px",
//                       borderRadius: "12px",
//                       border: "1px solid #e2e8f0",
//                       background: "#f8fafc",
//                       fontWeight: "700",
//                       outline: "none",
//                     }}
//                   />

//                   <div
//                     style={{
//                       fontSize: "11px",
//                       color: "#64748b",
//                       fontWeight: "600",
//                       marginTop: "6px",
//                     }}
//                   >
//                     Replaces Indent ID in Purchase History
//                   </div>
//                 </div>

//                 <div style={{ display: "flex", gap: "12px" }}>
//                   <div
//                     style={{
//                       padding: "14px 20px",
//                       background: "#eff6ff",
//                       borderRadius: "14px",
//                       minWidth: "140px",
//                     }}
//                   >
//                     <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
//                       TOTAL APPROVED QTY
//                     </div>
//                     <div style={{ fontSize: "20px", fontWeight: "900", color: "#1d4ed8" }}>
//                       {overallApprovedQty.toLocaleString("en-IN")}
//                     </div>
//                   </div>

//                   <div
//                     style={{
//                       padding: "14px 20px",
//                       background: "#ecfdf5",
//                       borderRadius: "14px",
//                       minWidth: "170px",
//                     }}
//                   >
//                     <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
//                       TOTAL PURCHASE AMOUNT
//                     </div>
//                     <div style={{ fontSize: "20px", fontWeight: "900", color: "#059669" }}>
//                       ₹{overallIntakeTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               {godownAmountTotals.length > 0 && (
//                 <div>
//                   <div
//                     style={{
//                       fontSize: "10px",
//                       fontWeight: "900",
//                       color: "#64748b",
//                       marginBottom: "10px",
//                     }}
//                   >
//                     GODOWN-WISE PURCHASE ALLOCATION
//                   </div>

//                   <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
//                     {godownAmountTotals.map((godown) => (
//                       <div
//                         key={godown.id}
//                         style={{
//                           padding: "10px 16px",
//                           background: "#f8fafc",
//                           border: "1px solid #e2e8f0",
//                           borderRadius: "10px",
//                           minWidth: "145px",
//                         }}
//                       >
//                         <div style={{ fontSize: "11px", fontWeight: "800", color: "#475569" }}>
//                           {godown.name}
//                         </div>
//                         <div style={{ fontSize: "16px", fontWeight: "900", color: "#6366f1", marginTop: "4px" }}>
//                           ₹{godown.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
//                         </div>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               )}
//             </div>

//             <div style={{ flex: 1, overflowY: 'auto', padding: '0 32px' }}>
//               {editableItems.length > 0 ? (
//                 <table style={{ width: "100%", minWidth: "1000px", borderCollapse: "collapse" }}>
//                   <thead style={{ position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
//                     <tr style={{ textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>
//                       <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b" }}>
//                         PRODUCT
//                       </th>

//                       {intakeGodowns.map((godown) => (
//                         <th
//                           key={godown.id}
//                           style={{
//                             padding: "18px 12px",
//                             fontSize: "11px",
//                             color: "#6366f1",
//                             textAlign: "center",
//                             minWidth: "145px",
//                           }}
//                         >
//                           {godown.name}
//                         </th>
//                       ))}

//                       <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "center" }}>
//                         UNIT PRICE
//                       </th>

//                       <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "center" }}>
//                         TOTAL QTY
//                       </th>

//                       <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "right" }}>
//                         TOTAL AMOUNT
//                       </th>
//                     </tr>
//                   </thead>

//                   <tbody>
//                     {editableItems.map((item, idx) => (
//                       <tr key={item.stockItemId || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
//                         <td style={{ padding: "18px 12px" }}>
//                           <div style={{ fontWeight: "800", color: "#1e293b" }}>
//                             {item.name}
//                           </div>

//                           <div style={{ marginTop: "5px", fontSize: "10px", color: "#64748b" }}>
//                             {item.group} • Per {item.unit}
//                           </div>

//                           <div style={{ marginTop: "8px" }}>
//                             <label
//                               style={{
//                                 display: "block",
//                                 marginBottom: "5px",
//                                 fontSize: "10px",
//                                 fontWeight: "800",
//                                 color: "#475569",
//                               }}
//                             >
//                               SUPPLIER FOR THIS PRODUCT
//                             </label>
//                             <select
//                               value={item.supplierId || selectedSupplierId || item.defaultSupplierId || ""}
//                               onChange={(e) => updateItemSupplier(idx, e.target.value)}
//                               disabled={!selectedSupplierId}
//                               style={{
//                                 width: "190px",
//                                 maxWidth: "100%",
//                                 padding: "8px",
//                                 borderRadius: "8px",
//                                 border: "1px solid #cbd5e1",
//                                 background: selectedSupplierId ? "#fff" : "#f1f5f9",
//                                 color: "#334155",
//                                 fontSize: "11px",
//                                 fontWeight: "700",
//                                 cursor: selectedSupplierId ? "pointer" : "not-allowed",
//                               }}
//                             >
//                               <option value="">-- Select supplier --</option>
//                               {suppliers
//                                 .filter((supplier) => supplier.active !== false)
//                                 .map((supplier) => (
//                                   <option key={supplier._id} value={supplier._id}>
//                                     {supplier.name}
//                                   </option>
//                                 ))}
//                             </select>
//                             {item.supplierId && item.supplierId !== selectedSupplierId && (
//                               <div style={{ marginTop: "4px", fontSize: "9px", color: "#059669", fontWeight: "800" }}>
//                                 Product-specific supplier
//                               </div>
//                             )}
//                           </div>
//                         </td>

//                         {intakeGodowns.map((godown) => {
//                           const entry = (item.godownQuantities || []).find(
//                             (g) => String(g.godownId) === godown.id
//                           );

//                           const approvedQty = Number(entry?.approvedQty || 0);
//                           const amount = approvedQty * Number(item.unitPrice || 0);

//                           return (
//                             <td
//                               key={godown.id}
//                               style={{
//                                 padding: "14px 10px",
//                                 textAlign: "center",
//                                 background: "#fafbff",
//                               }}
//                             >
//                               {entry ? (
//                                 <>
//                                   <input
//                                     type="number"
//                                     min="0"
//                                     step="any"
//                                     value={approvedQty}
//                                     disabled={!selectedSupplierId}
//                                     onChange={(e) =>
//                                       updateGodownQty(idx, godown.id, e.target.value)
//                                     }
//                                     style={{
//                                       width: "90px",
//                                       padding: "9px",
//                                       borderRadius: "8px",
//                                       border: selectedSupplierId
//                                         ? "2px solid #c7d2fe"
//                                         : "2px solid #e2e8f0",
//                                       textAlign: "center",
//                                       fontWeight: "800",
//                                       color: selectedSupplierId ? "#3730a3" : "#94a3b8",
//                                       background: selectedSupplierId ? "#fff" : "#e2e8f0",
//                                       outline: "none",
//                                       cursor: selectedSupplierId ? "text" : "not-allowed",
//                                     }}
//                                   />

//                                   <div style={{ fontSize: "10px", color: "#64748b", marginTop: "5px" }}>
//                                     {item.unit}
//                                   </div>

//                                   <div
//                                     style={{
//                                       fontSize: "11px",
//                                       color: "#059669",
//                                       fontWeight: "800",
//                                       marginTop: "5px",
//                                     }}
//                                   >
//                                     ₹{amount.toLocaleString("en-IN", {
//                                       maximumFractionDigits: 2,
//                                     })}
//                                   </div>
//                                 </>
//                               ) : (
//                                 <span style={{ color: "#94a3b8" }}>—</span>
//                               )}
//                             </td>
//                           );
//                         })}

//                         <td style={{ padding: "18px 12px", textAlign: "center" }}>
//                           <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
//                             <span style={{ color: "#64748b", fontWeight: "700" }}>₹</span>
//                             <input
//                               type="number"
//                               min="0"
//                               step="0.01"
//                               value={item.unitPrice}
//                               disabled={!selectedSupplierId}
//                               onChange={(e) => {
//                                 const newItems = [...editableItems];
//                                 newItems[idx] = {
//                                   ...newItems[idx],
//                                   unitPrice: Math.max(0, Number(e.target.value) || 0),
//                                 };
//                                 setEditableItems(newItems);
//                               }}
//                               style={{
//                                 width: "85px",
//                                 padding: "8px",
//                                 borderRadius: "8px",
//                                 border: "2px solid #e2e8f0",
//                                 textAlign: "center",
//                                 fontWeight: "800",
//                                 color: selectedSupplierId ? "#059669" : "#94a3b8",
//                                 background: selectedSupplierId ? "#fff" : "#e2e8f0",
//                                 cursor: selectedSupplierId ? "text" : "not-allowed",
//                               }}
//                             />
//                           </div>
//                         </td>

//                         <td style={{ padding: "18px 12px", textAlign: "center", fontWeight: "800" }}>
//                           {item.orderedQty.toLocaleString("en-IN")} {item.unit}
//                         </td>

//                         <td style={{ padding: "18px 12px", textAlign: "right", fontWeight: "900", color: "#6366f1" }}>
//                           ₹{(item.orderedQty * item.unitPrice).toLocaleString("en-IN", {
//                             maximumFractionDigits: 2,
//                           })}
//                         </td>
//                       </tr>
//                     ))}
//                   </tbody>
//                 </table>
//               ) : (
//                 <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "14px" }}>
//                   Please select a pending indent from the dropdown above
//                 </div>
//               )}
//             </div>

//             {editableItems.length > 0 && (
//               <div style={{ padding: '24px 32px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
//                 <button
//                   onClick={createPO}
//                   disabled={loading || !selectedSupplierId}
//                   style={{
//                     background: selectedSupplierId ? "#6366f1" : "#94a3b8",
//                     color: "#fff",
//                     border: "none",
//                     padding: "14px 32px",
//                     borderRadius: "14px",
//                     fontWeight: "800",
//                     cursor: loading || !selectedSupplierId ? "not-allowed" : "pointer",
//                     display: "flex",
//                     alignItems: "center",
//                     gap: "8px",
//                     opacity: !selectedSupplierId ? 0.65 : 1,
//                     boxShadow: selectedSupplierId
//                       ? "0 10px 15px -3px rgba(99, 102, 241, 0.3)"
//                       : "none",
//                   }}
//                 >
//                   <CheckCircle2 size={18}/> {loading ? "Creating Purchase Order..." : "Create Purchase Order"}
//                 </button>
//               </div>
//             )}
//           </div>
//         ) : view === "suppliers" ? (
//           /* SUPPLIERS MANAGEMENT TAB */
//           <div
//             style={{
//               flex: 1,
//               background: "#fff",
//               borderRadius: "24px",
//               border: "1px solid #e2e8f0",
//               padding: "24px",
//               overflowY: "auto",
//             }}
//           >
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: "16px",
//               }}
//             >
//               <div>
//                 <h2 style={{ margin: 0, color: "#0f172a" }}>
//                   Supplier Management
//                 </h2>
//                 <p style={{
//                   color: "#64748b",
//                   fontSize: "12px",
//                   margin: "4px 0 0",
//                 }}>
//                   Manage your registered suppliers
//                 </p>
//               </div>

//               <button
//                 onClick={openAddSupplier}
//                 style={{
//                   display: "flex",
//                   alignItems: "center",
//                   gap: "8px",
//                   padding: "12px 18px",
//                   border: "none",
//                   borderRadius: "10px",
//                   background: "#6366f1",
//                   color: "#fff",
//                   fontWeight: "700",
//                   cursor: "pointer",
//                 }}
//               >
//                 <Plus size={16} />
//                 Add Supplier
//               </button>
//             </div>

//             <div style={{
//               display: "flex",
//               gap: "16px",
//               marginBottom: "16px",
//             }}>
//               <div style={{
//                 background: "#eff6ff",
//                 padding: "16px",
//                 borderRadius: "12px",
//                 flex: 1,
//               }}>
//                 <div style={{ fontSize: "11px", color: "#64748b" }}>
//                   TOTAL SUPPLIERS
//                 </div>
//                 <div style={{ fontSize: "24px", fontWeight: "900" }}>
//                   {suppliers.length}
//                 </div>
//               </div>

//               <div style={{
//                 background: "#ecfdf5",
//                 padding: "16px",
//                 borderRadius: "12px",
//                 flex: 1,
//               }}>
//                 <div style={{ fontSize: "11px", color: "#64748b" }}>
//                   ACTIVE SUPPLIERS
//                 </div>
//                 <div style={{ fontSize: "24px", fontWeight: "900" }}>
//                   {suppliers.filter((s) => s.active !== false).length}
//                 </div>
//               </div>
//             </div>

//             {filteredSuppliers.length > 0 ? (
//               <table style={{
//                 width: "100%",
//                 borderCollapse: "collapse",
//                 textAlign: "left",
//               }}>
//                 <thead>
//                   <tr style={{ background: "#f8fafc" }}>
//                     {[
//                       "SUPPLIER",
//                       "CONTACT PERSON",
//                       "MOBILE",
//                       "EMAIL",
//                       "GST NUMBER",
//                       "STATUS",
//                       "ACTION",
//                     ].map((heading) => (
//                       <th
//                         key={heading}
//                         style={{
//                           padding: "14px 12px",
//                           fontSize: "10px",
//                           color: "#64748b",
//                         }}
//                       >
//                         {heading}
//                       </th>
//                     ))}
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {filteredSuppliers.map((supplier) => (
//                     <tr
//                       key={supplier._id}
//                       style={{ borderBottom: "1px solid #f1f5f9" }}
//                     >
//                       <td style={{ padding: "14px 12px", fontWeight: "800" }}>
//                         {supplier.name}
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         {supplier.contactPerson || "-"}
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         {supplier.mobile || "-"}
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         {supplier.email || "-"}
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         {supplier.gstNumber || "-"}
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         <span style={{
//                           color: supplier.active !== false ? "#15803d" : "#dc2626",
//                           fontWeight: "800",
//                         }}>
//                           {supplier.active !== false ? "Active" : "Inactive"}
//                         </span>
//                       </td>

//                       <td style={{ padding: "14px 12px" }}>
//                         {/* SUPPLIER-LEVEL PAYMENT BUTTON */}
//                         <button
//                           type="button"
//                           onClick={() => openSupplierPaymentForm(supplier)}
//                           title="Record payment for this supplier"
//                           style={{
//                             marginRight: "8px",
//                             border: "1px solid #bbf7d0",
//                             background: "#f0fdf4",
//                             color: "#15803d",
//                             padding: "8px 10px",
//                             borderRadius: "8px",
//                             cursor: "pointer",
//                             fontSize: "11px",
//                             fontWeight: "700",
//                           }}
//                         >
//                           Record Payment
//                         </button>

//                         {/* VIEW LEDGER BUTTON -> Switches to Ledgers Tab */}
//                         <button
//                           type="button"
//                           onClick={() => openSupplierLedger(supplier)}
//                           title="View Supplier Ledger"
//                           style={{
//                             marginRight: "8px",
//                             border: "1px solid #c7d2fe",
//                             background: "#eef2ff",
//                             color: "#4338ca",
//                             padding: "8px 10px",
//                             borderRadius: "8px",
//                             cursor: "pointer",
//                             fontSize: "11px",
//                             fontWeight: "700",
//                           }}
//                         >
//                           View Ledger
//                         </button>

//                         {/* EDIT BUTTON */}
//                         <button
//                           type="button"
//                           onClick={() => openEditSupplier(supplier)}
//                           title="Edit Supplier"
//                           style={{
//                             border: "1px solid #e2e8f0",
//                             background: "#fff",
//                             color: "#475569",
//                             padding: "8px",
//                             borderRadius: "8px",
//                             cursor: "pointer",
//                             display: "inline-flex",
//                             alignItems: "center",
//                             justifyContent: "center",
//                           }}
//                         >
//                           <Pencil size={15} color="#475569" />
//                         </button>

//                         {/* ACTIVATE / DEACTIVATE */}
//                         <button
//                           onClick={() => toggleSupplierStatus(supplier)}
//                           style={{
//                             marginLeft: "8px",
//                             border: "1px solid #e2e8f0",
//                             background: "#fff",
//                             padding: "8px 10px",
//                             borderRadius: "8px",
//                             cursor: "pointer",
//                             color: supplier.active !== false ? "#dc2626" : "#15803d",
//                             fontSize: "11px",
//                             fontWeight: "700",
//                           }}
//                         >
//                           {supplier.active !== false ? "Deactivate" : "Activate"}
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             ) : (
//               <div style={{
//                 textAlign: "center",
//                 padding: "60px",
//                 color: "#94a3b8",
//               }}>
//                 <Users size={35} />
//                 <p>No suppliers found.</p>
//               </div>
//             )}
//           </div>
//         ) : view === "ledgers" ? (
//           /* LEDGERS TAB: SHOWS EACH SUPPLIER INDIVIDUALLY PER PURCHASE ORDER WITH THEIR ITEMS & AMOUNTS */
//           <div
//             style={{
//               flex: 1,
//               background: "#fff",
//               borderRadius: "24px",
//               border: "1px solid #e2e8f0",
//               padding: "24px",
//               overflowY: "auto",
//             }}
//           >
//             {/* TOP BAR: SUPPLIER FILTER + DATE FILTERS */}
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "flex-end",
//                 gap: "16px",
//                 flexWrap: "wrap",
//                 paddingBottom: "20px",
//                 borderBottom: "1px solid #f1f5f9",
//                 marginBottom: "20px",
//               }}
//             >
//               <div>
//                 <h2 style={{ margin: 0, color: "#0f172a" }}>
//                   {selectedLedgerSupplier
//                     ? `Supplier Ledger — ${selectedLedgerSupplier.name}`
//                     : "Purchase Order Ledgers"}
//                 </h2>
//                 <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
//                   Supplier-wise purchase orders with invoice, individual supplier amounts, and purchased items
//                 </p>
//               </div>

//               <div
//                 style={{
//                   display: "flex",
//                   alignItems: "center",
//                   gap: "10px",
//                   flexWrap: "wrap",
//                 }}
//               >
//                 {/* OPTIONAL SUPPLIER FILTER */}
//                 <select
//                   value={selectedLedgerSupplier?._id || ""}
//                   onChange={(e) => {
//                     const supplier = suppliers.find((s) => s._id === e.target.value);
//                     openSupplierLedger(supplier || null);
//                   }}
//                   style={{
//                     padding: "10px 12px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "9px",
//                     background: "#f8fafc",
//                     color: "#0f172a",
//                     fontSize: "12px",
//                     fontWeight: "800",
//                     outline: "none",
//                     cursor: "pointer",
//                     minWidth: "200px",
//                   }}
//                 >
//                   <option value="">All Suppliers</option>
//                   {suppliers.map((supplier) => (
//                     <option key={supplier._id} value={supplier._id}>
//                       {supplier.name} {supplier.active === false ? "(Inactive)" : ""}
//                     </option>
//                   ))}
//                 </select>

//                 {/* DATE FILTER */}
//                 <select
//                   value={ledgerDateFilter}
//                   onChange={(e) => {
//                     setLedgerDateFilter(e.target.value);
//                     setSelectedBulkPOs({});
//                   }}
//                   style={{
//                     padding: "10px 12px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "9px",
//                     background: "#f8fafc",
//                     color: "#0f172a",
//                     fontSize: "12px",
//                     fontWeight: "700",
//                     outline: "none",
//                     cursor: "pointer",
//                   }}
//                 >
//                   <option value="all">All Dates</option>
//                   <option value="day">Today (Day Wise)</option>
//                   <option value="week">This Week (Week Wise)</option>
//                   <option value="month">This Month (Month Wise)</option>
//                   <option value="custom">Custom Date Range</option>
//                 </select>

//                 {ledgerDateFilter === "custom" && (
//                   <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
//                     <input
//                       type="date"
//                       value={ledgerCustomFrom}
//                       onChange={(e) => {
//                         setLedgerCustomFrom(e.target.value);
//                         setSelectedBulkPOs({});
//                       }}
//                       style={{
//                         padding: "8px 10px",
//                         border: "1px solid #cbd5e1",
//                         borderRadius: "8px",
//                         fontSize: "12px",
//                         background: "#fff",
//                       }}
//                     />
//                     <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "700" }}>
//                       to
//                     </span>
//                     <input
//                       type="date"
//                       value={ledgerCustomTo}
//                       onChange={(e) => {
//                         setLedgerCustomTo(e.target.value);
//                         setSelectedBulkPOs({});
//                       }}
//                       style={{
//                         padding: "8px 10px",
//                         border: "1px solid #cbd5e1",
//                         borderRadius: "8px",
//                         fontSize: "12px",
//                         background: "#fff",
//                       }}
//                     />
//                   </div>
//                 )}
//               </div>
//             </div>

//             {/* SUMMARY CARDS */}
//             {(() => {
//               const totals = allLedgerPOs.reduce(
//                 (acc, po) => {
//                   acc.purchases += po.totalAmount;
//                   acc.paid += po.paidAmount;
//                   acc.pending += po.balanceAmount;
//                   return acc;
//                 },
//                 { purchases: 0, paid: 0, pending: 0 }
//               );

//               return (
//                 <div
//                   style={{
//                     display: "grid",
//                     gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
//                     gap: "12px",
//                     marginBottom: "20px",
//                     alignItems: "stretch",
//                   }}
//                 >
//                   {[
//                     ["TOTAL PURCHASES AMOUNT", totals.purchases, "#2563eb"],
//                     ["TOTAL AMOUNT PAID", totals.paid, "#059669"],
//                     ["PENDING BALANCE TO PAY", totals.pending, "#dc2626"],
//                   ].map(([label, amount, valueColor]) => (
//                     <div
//                       key={label}
//                       style={{
//                         minWidth: 0,
//                         height: "78px",
//                         boxSizing: "border-box",
//                         display: "flex",
//                         flexDirection: "column",
//                         justifyContent: "center",
//                         padding: "12px 15px",
//                         borderRadius: "10px",
//                         background: "#f8fafc",
//                         border: "1px solid #e2e8f0",
//                       }}
//                     >
//                       <div
//                         style={{
//                           fontSize: "10px",
//                           color: "#64748b",
//                           fontWeight: "800",
//                         }}
//                       >
//                         {label}
//                       </div>

//                       <div
//                         style={{
//                           fontSize: "19px",
//                           fontWeight: "900",
//                           marginTop: "6px",
//                           color: valueColor,
//                         }}
//                       >
//                         ₹{Number(amount).toLocaleString("en-IN", {
//                           minimumFractionDigits: 2,
//                           maximumFractionDigits: 2,
//                         })}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               );
//             })()}

//             {/* SUPPLIER-WISE PURCHASE ORDERS LIST */}
//             {(() => {
//               const money = (value) =>
//                 `₹${Number(value || 0).toLocaleString("en-IN", {
//                   minimumFractionDigits: 2,
//                   maximumFractionDigits: 2,
//                 })}`;

//               const selectableUnpaidPOs = allLedgerPOs.filter(
//                 (po) => po.balanceAmount > 0.001 && po.supplierId
//               );

//               const allFilteredSelected =
//                 selectableUnpaidPOs.length > 0 &&
//                 selectableUnpaidPOs.every((po) => Boolean(selectedBulkPOs[po.poKey]));

//               const toggleSelectAllFilteredPOs = () => {
//                 if (allFilteredSelected) {
//                   setSelectedBulkPOs({});
//                 } else {
//                   const next = {};
//                   selectableUnpaidPOs.forEach((po) => {
//                     next[po.poKey] = po;
//                   });
//                   setSelectedBulkPOs(next);
//                 }
//               };

//               const selected = Object.values(selectedBulkPOs);
//               const selectedSupplierIds = new Set(
//                 selected.map((po) => po.supplierId).filter(Boolean)
//               );
//               const canMakeBulkPayment =
//                 selected.length > 0 && selectedSupplierIds.size === 1;

//               const selectedPurchaseTotal = selected.reduce(
//                 (sum, po) => sum + Number(po.totalAmount || 0),
//                 0
//               );
//               const selectedOutstandingTotal = selected.reduce(
//                 (sum, po) => sum + Number(po.balanceAmount || 0),
//                 0
//               );

//               return (
//                 <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
//                   {/* HEADER + BULK ACTION BAR */}
//                   <div
//                     style={{
//                       padding: "15px 18px",
//                       background: "#eef2ff",
//                       borderRadius: "12px",
//                       border: "1px solid #c7d2fe",
//                     }}
//                   >
//                     <div
//                       style={{
//                         display: "flex",
//                         justifyContent: "space-between",
//                         alignItems: "center",
//                         gap: "12px",
//                         flexWrap: "wrap",
//                       }}
//                     >
//                       <div>
//                         <div
//                           style={{
//                             fontSize: "12px",
//                             fontWeight: "900",
//                             color: "#4338ca",
//                           }}
//                         >
//                           SUPPLIER PURCHASE LEDGER ENTRIES ({allLedgerPOs.length})
//                         </div>
//                         <div
//                           style={{
//                             fontSize: "11px",
//                             color: "#64748b",
//                             marginTop: "4px",
//                           }}
//                         >
//                           Each supplier is listed individually with his own products, PO amount, paid amount, and balance
//                         </div>
//                       </div>

//                       {selectedLedgerSupplier && (
//                         <div
//                           style={{
//                             display: "flex",
//                             alignItems: "center",
//                             gap: "10px",
//                           }}
//                         >
//                           <button
//                             type="button"
//                             onClick={toggleSelectAllFilteredPOs}
//                             disabled={!selectableUnpaidPOs.length}
//                             style={{
//                               padding: "9px 14px",
//                               border: "1px solid #c7d2fe",
//                               borderRadius: "8px",
//                               background: allFilteredSelected ? "#4338ca" : "#fff",
//                               color: allFilteredSelected ? "#fff" : "#4338ca",
//                               fontSize: "11px",
//                               fontWeight: "800",
//                               cursor: selectableUnpaidPOs.length ? "pointer" : "not-allowed",
//                               opacity: selectableUnpaidPOs.length ? 1 : 0.5,
//                             }}
//                           >
//                             {allFilteredSelected
//                               ? "Deselect All"
//                               : `Select All Unpaid (${selectableUnpaidPOs.length})`}
//                           </button>

//                           <button
//                             type="button"
//                             onClick={openBulkPayment}
//                             disabled={!canMakeBulkPayment}
//                             style={{
//                               padding: "9px 16px",
//                               border: "none",
//                               borderRadius: "8px",
//                               background: canMakeBulkPayment ? "#059669" : "#cbd5e1",
//                               color: "#fff",
//                               fontSize: "11px",
//                               fontWeight: "900",
//                               cursor: canMakeBulkPayment ? "pointer" : "not-allowed",
//                             }}
//                           >
//                             + Make Payment ({selected.length})
//                           </button>
//                         </div>
//                       )}
//                     </div>

//                     {selected.length > 0 && (
//                       <div
//                         style={{
//                           display: "flex",
//                           gap: "12px",
//                           marginTop: "14px",
//                           flexWrap: "wrap",
//                         }}
//                       >
//                         <div
//                           style={{
//                             flex: 1,
//                             minWidth: "160px",
//                             padding: "10px",
//                             background: "#fff",
//                             borderRadius: "8px",
//                           }}
//                         >
//                           <div style={{ fontSize: "9px", color: "#64748b" }}>
//                             SELECTED PURCHASE AMOUNT
//                           </div>
//                           <strong style={{ color: "#2563eb", fontSize: "15px" }}>
//                             {money(selectedPurchaseTotal)}
//                           </strong>
//                         </div>

//                         <div
//                           style={{
//                             flex: 1,
//                             minWidth: "160px",
//                             padding: "10px",
//                             background: "#fff",
//                             borderRadius: "8px",
//                           }}
//                         >
//                           <div style={{ fontSize: "9px", color: "#64748b" }}>
//                             SELECTED OUTSTANDING
//                           </div>
//                           <strong style={{ color: "#dc2626", fontSize: "15px" }}>
//                             {money(selectedOutstandingTotal)}
//                           </strong>
//                         </div>
//                       </div>
//                     )}
//                   </div>

//                   {/* INDIVIDUAL SUPPLIER PO CARDS */}
//                   {allLedgerPOs.length > 0 ? (
//                     allLedgerPOs.map((po) => {
//                       const isExpanded = Boolean(
//                         expandedLedgerPOs[`${po.poKey}-expanded`]
//                       );
//                       const isSelected = Boolean(selectedBulkPOs[po.poKey]);

//                       const poPayments =
//                         selectedLedgerSupplier && supplierLedger?.ledger
//                           ? (supplierLedger.ledger || []).filter((payment) => {
//                               const paymentPoId = String(
//                                 payment.purchaseOrderId?._id ||
//                                   payment.purchaseOrderId ||
//                                   ""
//                               );
//                               return (
//                                 payment.type === "payment" &&
//                                 paymentPoId === po.purchaseOrderId
//                               );
//                             })
//                           : [];

//                       return (
//                         <div
//                           key={po.poKey}
//                           style={{
//                             border: "1px solid #e2e8f0",
//                             borderRadius: "16px",
//                             overflow: "hidden",
//                             background: "#fff",
//                           }}
//                         >
//                           {/* PO HEADER ROW */}
//                           <div
//                             style={{
//                               padding: "12px 16px",
//                               background: isSelected ? "#f0fdf4" : "#f8fafc",
//                               borderBottom: isExpanded ? "1px solid #e2e8f0" : "none",
//                             }}
//                           >
//                             <div
//                               style={{
//                                 display: "grid",
//                                 gridTemplateColumns: selectedLedgerSupplier
//                                   ? "28px 1.2fr 1.4fr 1fr 1fr 1fr 100px"
//                                   : "1.2fr 1.4fr 1fr 1fr 1fr 100px",
//                                 alignItems: "center",
//                                 gap: "12px",
//                               }}
//                             >
//                               {selectedLedgerSupplier && (
//                                 <input
//                                   type="checkbox"
//                                   checked={isSelected}
//                                   disabled={po.balanceAmount <= 0.001}
//                                   onChange={() => toggleBulkPOSelection(po)}
//                                   style={{
//                                     width: "16px",
//                                     height: "16px",
//                                     cursor:
//                                       po.balanceAmount > 0.001
//                                         ? "pointer"
//                                         : "not-allowed",
//                                   }}
//                                 />
//                               )}

//                               {/* INVOICE & DATE */}
//                               <div style={{ minWidth: 0 }}>
//                                 <div
//                                   style={{
//                                     fontSize: "9px",
//                                     fontWeight: "800",
//                                     color: "#94a3b8",
//                                   }}
//                                 >
//                                   INVOICE
//                                 </div>
//                                 <div
//                                   style={{
//                                     fontSize: "13px",
//                                     fontWeight: "900",
//                                     color: "#1e293b",
//                                   }}
//                                 >
//                                   {po.indentNo}
//                                 </div>
//                                 <div
//                                   style={{
//                                     fontSize: "10px",
//                                     color: "#64748b",
//                                     marginTop: "2px",
//                                   }}
//                                 >
//                                   {po.date
//                                     ? new Date(po.date).toLocaleDateString("en-GB")
//                                     : "-"}
//                                 </div>
//                               </div>

//                               {/* INDIVIDUAL SUPPLIER NAME */}
//                               <div style={{ minWidth: 0 }}>
//                                 <div
//                                   style={{
//                                     fontSize: "9px",
//                                     fontWeight: "800",
//                                     color: "#94a3b8",
//                                   }}
//                                 >
//                                   SUPPLIER
//                                 </div>
//                                 <div
//                                   style={{
//                                     fontSize: "12px",
//                                     fontWeight: "800",
//                                     color: "#334155",
//                                     overflow: "hidden",
//                                     textOverflow: "ellipsis",
//                                     whiteSpace: "nowrap",
//                                   }}
//                                   title={po.supplierName}
//                                 >
//                                   {po.supplierName}
//                                 </div>
//                                 {po.isMultiSupplierPO && (
//                                   <span
//                                     style={{
//                                       display: "inline-block",
//                                       marginTop: "3px",
//                                       padding: "2px 6px",
//                                       borderRadius: "5px",
//                                       background: "#eef2ff",
//                                       color: "#4338ca",
//                                       fontSize: "9px",
//                                       fontWeight: "800",
//                                     }}
//                                   >
//                                     Split PO
//                                   </span>
//                                 )}
//                               </div>

//                               {/* SUPPLIER PO AMOUNT */}
//                               <div>
//                                 <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
//                                   PO AMOUNT
//                                 </div>
//                                 <strong style={{ fontSize: "12px", color: "#2563eb" }}>
//                                   {money(po.totalAmount)}
//                                 </strong>
//                               </div>

//                               {/* SUPPLIER PAID AMOUNT */}
//                               <div>
//                                 <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
//                                   PAID
//                                 </div>
//                                 <strong style={{ fontSize: "12px", color: "#059669" }}>
//                                   {money(po.paidAmount)}
//                                 </strong>
//                               </div>

//                               {/* SUPPLIER BALANCE AMOUNT */}
//                               <div>
//                                 <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
//                                   BALANCE
//                                 </div>
//                                 <strong style={{ fontSize: "12px", color: "#dc2626" }}>
//                                   {money(po.balanceAmount)}
//                                 </strong>
//                               </div>

//                               {/* EXPAND / COLLAPSE DROPDOWN BUTTON */}
//                               <button
//                                 type="button"
//                                 onClick={() =>
//                                   setExpandedLedgerPOs((prev) => ({
//                                     ...prev,
//                                     [`${po.poKey}-expanded`]: !prev[`${po.poKey}-expanded`],
//                                   }))
//                                 }
//                                 style={{
//                                   padding: "7px 10px",
//                                   border: "1px solid #c7d2fe",
//                                   borderRadius: "8px",
//                                   background: isExpanded ? "#4338ca" : "#eef2ff",
//                                   color: isExpanded ? "#fff" : "#4338ca",
//                                   fontSize: "10px",
//                                   fontWeight: "800",
//                                   cursor: "pointer",
//                                 }}
//                               >
//                                 {isExpanded ? "▲ Hide" : `▼ Items (${po.items.length})`}
//                               </button>
//                             </div>
//                           </div>

//                           {/* EXPANDABLE SUPPLIER ITEMS & PAYMENT ACTIONS */}
//                           {isExpanded && (
//                             <div
//                               style={{
//                                 padding: "16px 20px",
//                                 background: "#f8fafc",
//                               }}
//                             >
//                               <div
//                                 style={{
//                                   display: "flex",
//                                   justifyContent: "space-between",
//                                   alignItems: "center",
//                                   marginBottom: "10px",
//                                   flexWrap: "wrap",
//                                   gap: "8px",
//                                 }}
//                               >
//                                 <div
//                                   style={{
//                                     fontSize: "11px",
//                                     fontWeight: "900",
//                                     color: "#4338ca",
//                                   }}
//                                 >
//                                   {po.supplierName.toUpperCase()} — ITEMS ({po.items.length})
//                                 </div>

//                                 {po.supplierId && (
//                                   <button
//                                     type="button"
//                                     disabled={po.balanceAmount <= 0.001}
//                                     onClick={() =>
//                                       openPoPaymentForm(
//                                         {
//                                           supplierId: po.supplierId,
//                                           supplierName: po.supplierName,
//                                           poAmount: po.totalAmount,
//                                           paidAmount: po.paidAmount,
//                                           balanceAmount: po.balanceAmount,
//                                         },
//                                         po.purchaseOrderId
//                                       )
//                                     }
//                                     style={{
//                                       padding: "6px 12px",
//                                       border: "none",
//                                       borderRadius: "7px",
//                                       background:
//                                         po.balanceAmount > 0.001
//                                           ? "#059669"
//                                           : "#cbd5e1",
//                                       color: "#fff",
//                                       fontSize: "10px",
//                                       fontWeight: "800",
//                                       cursor:
//                                         po.balanceAmount > 0.001
//                                           ? "pointer"
//                                           : "not-allowed",
//                                     }}
//                                   >
//                                     {po.balanceAmount > 0.001
//                                       ? `Record Payment (${po.supplierName})`
//                                       : "Fully Paid"}
//                                   </button>
//                                 )}
//                               </div>

//                               {/* SUPPLIER'S PURCHASED ITEMS TABLE */}
//                               <div
//                                 style={{
//                                   overflowX: "auto",
//                                   background: "#fff",
//                                   border: "1px solid #e2e8f0",
//                                   borderRadius: "10px",
//                                 }}
//                               >
//                                 <table
//                                   style={{
//                                     width: "100%",
//                                     borderCollapse: "collapse",
//                                   }}
//                                 >
//                                   <thead>
//                                     <tr style={{ background: "#eef2ff" }}>
//                                       {[
//                                         "PRODUCT",
//                                         "QUANTITY",
//                                         "UNIT PRICE",
//                                         "AMOUNT",
//                                       ].map((heading) => (
//                                         <th
//                                           key={heading}
//                                           style={{
//                                             padding: "11px 12px",
//                                             textAlign: "left",
//                                             fontSize: "10px",
//                                             color: "#475569",
//                                           }}
//                                         >
//                                           {heading}
//                                         </th>
//                                       ))}
//                                     </tr>
//                                   </thead>
//                                   <tbody>
//                                     {po.items.map((item) => (
//                                       <tr
//                                         key={item.key}
//                                         style={{
//                                           borderTop: "1px solid #f1f5f9",
//                                         }}
//                                       >
//                                         <td
//                                           style={{
//                                             padding: "11px 12px",
//                                             fontSize: "12px",
//                                             fontWeight: "800",
//                                             color: "#1e293b",
//                                           }}
//                                         >
//                                           {item.productName}
//                                         </td>
//                                         <td
//                                           style={{
//                                             padding: "11px 12px",
//                                             fontSize: "12px",
//                                           }}
//                                         >
//                                           {item.quantity.toLocaleString("en-IN")} {item.unit}
//                                         </td>
//                                         <td
//                                           style={{
//                                             padding: "11px 12px",
//                                             fontSize: "12px",
//                                           }}
//                                         >
//                                           {money(item.unitPrice)}
//                                         </td>
//                                         <td
//                                           style={{
//                                             padding: "11px 12px",
//                                             fontSize: "12px",
//                                             fontWeight: "900",
//                                             color: "#2563eb",
//                                           }}
//                                         >
//                                           {money(item.amount)}
//                                         </td>
//                                       </tr>
//                                     ))}
//                                   </tbody>
//                                 </table>
//                               </div>

//                               {/* PAYMENT TRANSACTIONS IF LOADED */}
//                               {poPayments.length > 0 && (
//                                 <div style={{ marginTop: "14px" }}>
//                                   <div
//                                     style={{
//                                       fontSize: "11px",
//                                       fontWeight: "900",
//                                       color: "#059669",
//                                       marginBottom: "8px",
//                                     }}
//                                   >
//                                     PAYMENT TRANSACTIONS ({poPayments.length})
//                                   </div>
//                                   <div
//                                     style={{
//                                       overflowX: "auto",
//                                       background: "#fff",
//                                       border: "1px solid #e2e8f0",
//                                       borderRadius: "10px",
//                                     }}
//                                   >
//                                     <table
//                                       style={{
//                                         width: "100%",
//                                         borderCollapse: "collapse",
//                                       }}
//                                     >
//                                       <thead>
//                                         <tr style={{ background: "#ecfdf5" }}>
//                                           {[
//                                             "DATE",
//                                             "METHOD",
//                                             "REFERENCE",
//                                             "NOTES",
//                                             "AMOUNT PAID",
//                                           ].map((heading) => (
//                                             <th
//                                               key={heading}
//                                               style={{
//                                                 padding: "10px 12px",
//                                                 textAlign: "left",
//                                                 fontSize: "10px",
//                                                 color: "#475569",
//                                               }}
//                                             >
//                                               {heading}
//                                             </th>
//                                           ))}
//                                         </tr>
//                                       </thead>
//                                       <tbody>
//                                         {poPayments
//                                           .sort((a, b) => new Date(b.date) - new Date(a.date))
//                                           .map((payment, pIdx) => (
//                                             <tr
//                                               key={payment._id || pIdx}
//                                               style={{ borderTop: "1px solid #f1f5f9" }}
//                                             >
//                                               <td style={{ padding: "10px 12px", fontSize: "11px" }}>
//                                                 {payment.date
//                                                   ? new Date(payment.date).toLocaleDateString("en-GB")
//                                                   : "-"}
//                                               </td>
//                                               <td
//                                                 style={{
//                                                   padding: "10px 12px",
//                                                   fontSize: "11px",
//                                                   fontWeight: "700",
//                                                 }}
//                                               >
//                                                 {payment.method || "-"}
//                                               </td>
//                                               <td style={{ padding: "10px 12px", fontSize: "11px" }}>
//                                                 {payment.reference || "-"}
//                                               </td>
//                                               <td style={{ padding: "10px 12px", fontSize: "11px" }}>
//                                                 {payment.notes || "-"}
//                                               </td>
//                                               <td
//                                                 style={{
//                                                   padding: "10px 12px",
//                                                   fontSize: "12px",
//                                                   fontWeight: "900",
//                                                   color: "#059669",
//                                                 }}
//                                               >
//                                                 {money(payment.credit)}
//                                               </td>
//                                             </tr>
//                                           ))}
//                                       </tbody>
//                                     </table>
//                                   </div>
//                                 </div>
//                               )}
//                             </div>
//                           )}
//                         </div>
//                       );
//                     })
//                   ) : (
//                     <div
//                       style={{
//                         padding: "50px 20px",
//                         textAlign: "center",
//                         color: "#94a3b8",
//                         border: "1px dashed #cbd5e1",
//                         borderRadius: "12px",
//                       }}
//                     >
//                       No Purchase Orders found.
//                     </div>
//                   )}
//                 </div>
//               );
//             })()}
//           </div>
//         ) : (view === "bills" || view === "payments") ? (
//           /* BILLS / PAYMENTS TAB: VENDOR-WISE REGISTER */
//           <div
//             style={{
//               flex: 1,
//               background: "#fff",
//               borderRadius: "18px",
//               border: "1px solid #e2e8f0",
//               padding: "22px",
//               overflow: "visible",
//               minWidth: 0,
//             }}
//           >
//             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
//               <div>
//                 <h2 style={{ margin: 0, color: "#0f172a", fontSize: "20px" }}>{view === "payments" ? "Vendor Payments Register" : "Unpaid Bills Register"}</h2>
//                 <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: "12px" }}>{view === "payments" ? "Bills with recorded payments, including partially and fully paid bills." : "Only bills with no recorded payment are shown here."}</p>
//               </div>
//               <div style={{ display: "flex", alignItems: "flex-end", gap: "10px", flexWrap: "wrap" }}>
//                 <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>
//                   DATE FILTER
//                   <select value={billDateFilter} onChange={(e) => setBillDateFilter(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px", background: "#fff" }}>
//                     <option value="all">All</option><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option><option value="custom">Custom</option>
//                   </select>
//                 </label>
//                 {billDateFilter === "custom" && <>
//                   <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>FROM DATE<input type="date" value={billCustomFrom} max={billCustomTo || undefined} onChange={(e) => setBillCustomFrom(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px" }} /></label>
//                   <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>TO DATE<input type="date" value={billCustomTo} min={billCustomFrom || undefined} onChange={(e) => setBillCustomTo(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px" }} /></label>
//                 </>}
//                 <button type="button" onClick={exportVendorBillsToExcel} disabled={!displayedBills.length} style={{ display: "inline-flex", alignItems: "center", gap: "7px", padding: "10px 13px", border: "none", borderRadius: "8px", background: displayedBills.length ? "#15803d" : "#94a3b8", color: "#fff", fontSize: "11px", fontWeight: "800", cursor: displayedBills.length ? "pointer" : "not-allowed" }}><Download size={14} /> Excel</button>
//                 <div style={{ textAlign: "right", minWidth: "130px" }}>
//                   <div style={{ color: "#64748b", fontSize: "10px", fontWeight: "800" }}>GRAND TOTAL</div>
//                   <div style={{ color: "#0f172a", fontSize: "22px", fontWeight: "900" }}>₹{billsGrandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
//                 </div>
//               </div>
//             </div>

//             <div style={{ width: "100%", maxWidth: "100%", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
//               <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "10px", color: "#1e293b" }}>
//                 <colgroup>
//                   {["12%", "7%", "7%", "11%", "6%", "7%", "7%", "6%", "7%", "9%", "6%", "8%", "7%"].map((width, index) => <col key={index} style={{ width }} />)}
//                 </colgroup>
//                 <thead>
//                   <tr style={{ background: "#eef2f7", color: "#334155" }}>
//                     {["VENDOR NAME", "BILL NO", "DATE", "ITEM", "QTY", "PRICE", "TOTAL", "CHANGE", "OLD PRICE", "PAYMENT STATUS", "PAID", "BALANCE DUE", "ACTION"].map((heading) => (
//                       <th key={heading} style={{ padding: "8px 4px", border: "1px solid #cbd5e1", textAlign: "center", whiteSpace: "normal", overflowWrap: "anywhere", fontSize: "9px", lineHeight: 1.2 }}>{heading}</th>
//                     ))}
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {displayedBills.length ? displayedBills.map((vendor) => {
//                     const rowCount = vendor.bills.reduce((sum, bill) => sum + Math.max(1, bill.items.length), 0);
//                     let vendorCellShown = false;
//                     return (
//                       <React.Fragment key={vendor.supplierId || vendor.vendorName}>
//                         {vendor.bills.map((bill) => bill.items.length ? bill.items.map((line, lineIndex) => (
//                           <tr key={line.key} style={{ background: "#fff" }}>
//                             {!vendorCellShown && (<td rowSpan={rowCount + 1} style={{ padding: "7px 4px", border: "1px solid #cbd5e1", fontWeight: "800", verticalAlign: "top", overflowWrap: "anywhere" }}>{vendor.vendorName}</td>)}
//                             {(() => { if (!vendorCellShown) vendorCellShown = true; return null; })()}
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{lineIndex === 0 ? bill.invoiceNumber : ""}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{lineIndex === 0 && bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : ""}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{line.productName}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", whiteSpace: "nowrap" }}>{line.quantity.toLocaleString("en-IN")} {line.unit}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", whiteSpace: "nowrap" }}>{line.unitPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", whiteSpace: "nowrap" }}>{line.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", fontWeight: "900", color: line.priceChange === "up" ? "#dc2626" : line.priceChange === "down" ? "#15803d" : line.priceChange === "same" ? "#ca8a04" : "#64748b" }}>{line.priceChange === "up" ? "▲ UP" : line.priceChange === "down" ? "▼ DOWN" : line.priceChange === "same" ? "● SAME" : "NEW"}</td>
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left" }}>{line.oldPrice === null ? "—" : <>{line.oldPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{line.oldVendorName ? <div style={{ fontSize: "8px", color: "#64748b" }}>{line.oldVendorName}</div> : null}</>}</td>
//                             {lineIndex === 0 && <>
//                               <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}><span style={{ display: "inline-block", padding: "4px 7px", borderRadius: "999px", fontSize: "10px", fontWeight: "900", color: bill.paymentStatus === "Paid" ? "#166534" : bill.paymentStatus === "Partially Paid" ? "#92400e" : "#b91c1c", background: bill.paymentStatus === "Paid" ? "#dcfce7" : bill.paymentStatus === "Partially Paid" ? "#fef3c7" : "#fee2e2" }}>{bill.paymentStatus.toUpperCase()}</span></td>
//                               <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", whiteSpace: "nowrap" }}>₹{bill.paid.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                               <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", whiteSpace: "nowrap", color: bill.balance > 0.005 ? "#b91c1c" : "#166534", fontWeight: "800" }}>₹{bill.balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                               <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>
//                                 <button type="button" disabled={bill.balance <= 0.005 || !bill.supplierId} onClick={() => openPoPaymentForm({ supplierId: bill.supplierId, supplierName: bill.supplierName, balanceAmount: bill.balance }, bill.purchaseOrderId)} style={{ border: "1px solid #bbf7d0", background: bill.balance > 0.005 ? "#f0fdf4" : "#f1f5f9", color: bill.balance > 0.005 ? "#15803d" : "#94a3b8", padding: "6px 8px", borderRadius: "6px", cursor: bill.balance > 0.005 ? "pointer" : "not-allowed", fontSize: "10px", fontWeight: "800" }}>{bill.balance > 0.005 ? "Record Payment" : "Paid"}</button>
//                               </td>
//                             </>}
//                           </tr>
//                         )) : (
//                           <tr key={bill.key}>
//                             {!vendorCellShown && <td rowSpan={rowCount + 1} style={{ padding: "7px 4px", border: "1px solid #cbd5e1", fontWeight: "800", verticalAlign: "top", overflowWrap: "anywhere" }}>{vendor.vendorName}</td>}
//                             <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{bill.invoiceNumber}</td><td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : "—"}</td><td colSpan={6} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", color: "#64748b" }}>No line items</td>
//                           </tr>
//                         ))}
//                         <tr style={{ background: "#f8fafc", fontWeight: "800" }}>
//                           <td colSpan={5} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left" }}>BILL TOTAL</td>
//                           <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left" }}>₹{vendor.total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
//                           <td colSpan={2} style={{ border: "1px solid #cbd5e1" }} />
//                           <td style={{ border: "1px solid #cbd5e1" }} />
//                           <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left" }}>PAID ₹{vendor.paid.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                           <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "left", color: vendor.balance > 0.005 ? "#b91c1c" : "#166534" }}>DUE ₹{vendor.balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                           <td style={{ border: "1px solid #cbd5e1" }} />
//                         </tr>
//                       </React.Fragment>
//                     );
//                   }) : (
//                     <tr><td colSpan={13} style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>{view === "payments" ? "No bills with recorded payments found for this date range." : "No unpaid bills found for this date range."}</td></tr>
//                   )}
//                 </tbody>
//                 {displayedBills.length > 0 && (
//                   <tfoot><tr style={{ background: "#e2e8f0", fontWeight: "900" }}>
//                     <td colSpan={6} style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "left" }}>GRAND TOTAL</td>
//                     <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "left" }}>₹{billsGrandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
//                     <td colSpan={3} style={{ border: "1px solid #cbd5e1" }} />
//                     <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "left" }}>PAID ₹{displayedBills.reduce((sum, vendor) => sum + vendor.paid, 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                     <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "left", color: "#b91c1c" }}>DUE ₹{displayedBills.reduce((sum, vendor) => sum + vendor.balance, 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
//                     <td style={{ border: "1px solid #cbd5e1" }} />
//                   </tr></tfoot>
//                 )}
//               </table>
//             </div>
//             <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginTop: "14px", fontSize: "11px", color: "#64748b" }}>
//               <span><strong style={{ color: "#dc2626" }}>▲ UP</strong> Price increased</span>
//               <span><strong style={{ color: "#15803d" }}>▼ DOWN</strong> Price decreased</span>
//               <span><strong style={{ color: "#ca8a04" }}>● SAME</strong> No price change</span>
//               <span>NEW = No previous purchase price found</span>
//             </div>
//           </div>
//         ) : null}
//       </div>

//       {/* SUPPLIER FORM MODAL */}
//       {showSupplierForm && (
//         <div
//           style={{
//             position: "fixed",
//             inset: 0,
//             background: "rgba(15, 23, 42, 0.55)",
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "center",
//             zIndex: 1000,
//             padding: "20px",
//           }}
//         >
//           <form
//             onSubmit={saveSupplier}
//             style={{
//               width: "100%",
//               maxWidth: "650px",
//               maxHeight: "90vh",
//               overflowY: "auto",
//               background: "#fff",
//               borderRadius: "20px",
//               padding: "28px",
//               boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
//             }}
//           >
//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//                 marginBottom: "5px",
//               }}
//             >
//               <h2 style={{ margin: 0, color: "#0f172a" }}>
//                 {editingSupplier ? "Edit Supplier" : "Add Supplier"}
//               </h2>

//               <button
//                 type="button"
//                 onClick={() => setShowSupplierForm(false)}
//                 style={{
//                   border: "none",
//                   background: "#f1f5f9",
//                   borderRadius: "8px",
//                   padding: "8px 12px",
//                   cursor: "pointer",
//                   color: "#334155"
//                 }}
//               >
//                 ✕
//               </button>
//             </div>

//             <div
//               style={{
//                 display: "grid",
//                 gridTemplateColumns: "1fr 1fr",
//                 gap: "16px",
//               }}
//             >
//               {[
//                 ["name", "Supplier Name", true],
//                 ["contactPerson", "Contact Person"],
//                 ["mobile", "Mobile Number"],
//                 ["email", "Email"],
//                 ["gstNumber", "GST Number"],
//               ].map(([name, label, required]) => (
//                 <div key={name}>
//                   <label
//                     style={{
//                       display: "block",
//                       fontSize: "11px",
//                       fontWeight: "800",
//                       color: "#475569",
//                       marginBottom: "7px",
//                     }}
//                   >
//                     {label} {required ? "*" : ""}
//                   </label>

//                   <input
//                     name={name}
//                     type="text"
//                     value={supplierForm[name]}
//                     onChange={handleSupplierFormChange}
//                     required={Boolean(required)}
//                     style={{
//                       width: "100%",
//                       boxSizing: "border-box",
//                       padding: "11px",
//                       border: "1px solid #e2e8f0",
//                       borderRadius: "9px",
//                       outline: "none",
//                     }}
//                   />
//                 </div>
//               ))}

//               <div style={{ gridColumn: "1 / -1" }}>
//                 <label
//                   style={{
//                     display: "block",
//                     fontSize: "11px",
//                     fontWeight: "800",
//                     color: "#475569",
//                     marginBottom: "7px",
//                   }}
//                 >
//                   Address
//                 </label>

//                 <textarea
//                   name="address"
//                   value={supplierForm.address}
//                   onChange={handleSupplierFormChange}
//                   rows={2}
//                   style={{
//                     width: "100%",
//                     boxSizing: "border-box",
//                     padding: "11px",
//                     border: "1px solid #e2e8f0",
//                     borderRadius: "9px",
//                     resize: "vertical",
//                   }}
//                 />
//               </div>

//               <div style={{ gridColumn: "1 / -1" }}>
//                 <label
//                   style={{
//                     display: "block",
//                     fontSize: "11px",
//                     fontWeight: "800",
//                     color: "#475569",
//                     marginBottom: "7px",
//                   }}
//                 >
//                   Notes
//                 </label>

//                 <textarea
//                   name="notes"
//                   value={supplierForm.notes}
//                   onChange={handleSupplierFormChange}
//                   rows={3}
//                   style={{
//                     width: "100%",
//                     boxSizing: "border-box",
//                     padding: "11px",
//                     border: "1px solid #e2e8f0",
//                     borderRadius: "9px",
//                     resize: "vertical",
//                   }}
//                 />
//               </div>
//             </div>

//             <div
//               style={{
//                 display: "flex",
//                 justifyContent: "flex-end",
//                 gap: "12px",
//                 marginTop: "24px",
//               }}
//             >
//               <button
//                 type="button"
//                 onClick={() => setShowSupplierForm(false)}
//                 style={{
//                   padding: "12px 20px",
//                   border: "1px solid #e2e8f0",
//                   background: "#fff",
//                   borderRadius: "10px",
//                   fontWeight: "700",
//                   color: "#334155",
//                   cursor: "pointer",
//                 }}
//               >
//                 Cancel
//               </button>

//               <button
//                 type="submit"
//                 disabled={savingSupplier}
//                 style={{
//                   padding: "12px 22px",
//                   border: "none",
//                   background: "#6366f1",
//                   color: "#fff",
//                   borderRadius: "10px",
//                   fontWeight: "800",
//                   cursor: savingSupplier ? "not-allowed" : "pointer",
//                   opacity: savingSupplier ? 0.7 : 1,
//                 }}
//               >
//                 {savingSupplier
//                   ? "Saving..."
//                   : editingSupplier
//                   ? "Update Supplier"
//                   : "Save Supplier"}
//               </button>
//             </div>
//           </form>
//         </div>
//       )}

//       {/* PREMIUM SUPPLIER PAYMENT MODAL */}
//       {showBillGenerator && activePO && (
//         <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
//           <div style={{ width: "min(620px, 96vw)", maxHeight: "85vh", overflowY: "auto", background: "#fff", borderRadius: 16, padding: 22 }}>
//             <h3 style={{ margin: "0 0 14px", color: "#0f172a" }}>Generate Vendor Bill</h3>
//             <label style={{ display: "block", fontSize: 11, fontWeight: 800, marginBottom: 6 }}>BILL NUMBER</label>
//             <input value={billNumberDraft} onChange={(e) => setBillNumberDraft(e.target.value)} placeholder="Enter actual vendor bill number" style={{ width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 14 }} />
//             <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><strong>Select stock items (one supplier per bill)</strong><button type="button" onClick={() => { const billed = new Set((activePO.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))); const remaining = (activePO.items || []).filter(item => !billed.has(String(item.stockItemId?._id || item.stockItemId))); const firstSupplier = remaining.length ? getPOItemSupplierKey(remaining[0]) : null; setSelectedBillItemIds(remaining.filter(item => getPOItemSupplierKey(item) === firstSupplier).map(item => String(item.stockItemId?._id || item.stockItemId))); }}>Select all remaining from first supplier</button></div>
//             {(activePO.items || []).map((item) => { const id = String(item.stockItemId?._id || item.stockItemId); const billed = (activePO.generatedBills || []).some(b => (b.items || []).some(i => String(i.stockItemId?._id || i.stockItemId) === id)); const supplierId = getPOItemSupplierKey(item); const supplierName = item.supplierId?.name || activePO.supplierId?.name || suppliers.find((supplier) => String(supplier._id) === supplierId)?.name || "Unassigned Supplier"; return <label key={id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 0", borderBottom: "1px solid #f1f5f9", color: billed ? "#94a3b8" : "#334155" }}><input type="checkbox" disabled={billed} checked={!billed && selectedBillItemIds.includes(id)} onChange={(e) => setSelectedBillItemIds((prev) => e.target.checked ? [...prev, id] : prev.filter(x => x !== id))} /><span style={{ flex: 1 }}><strong>{item.stockItemId?.name || getStockDetails(id).name}</strong><small style={{ display: "block", color: "#64748b", marginTop: 2 }}>{supplierName}</small></span><span>₹{Number(item.amount || 0).toLocaleString("en-IN")}</span>{billed ? <small>Already billed</small> : null}</label>; })}
//             <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}><button type="button" onClick={() => setShowBillGenerator(false)} style={{ padding: "9px 14px", border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff" }}>Cancel</button><button type="button" disabled={savingBill || !billNumberDraft.trim() || !selectedBillItemIds.length} onClick={generateSelectedBill} style={{ padding: "9px 14px", border: 0, borderRadius: 8, background: "#4f46e5", color: "#fff", fontWeight: 800 }}>{savingBill ? "Generating..." : `Generate Bill (${selectedBillItemIds.length})`}</button></div>
//           </div>
//         </div>
//       )}

//       {showPaymentForm && (
//         <div
//           style={{
//             position: "fixed",
//             inset: 0,
//             zIndex: 99999,
//             display: "flex",
//             alignItems: "center",
//             justifyContent: "center",
//             padding: "20px",
//             background: "rgba(15, 23, 42, 0.65)",
//             backdropFilter: "blur(8px)",
//           }}
//         >
//           <div
//             role="dialog"
//             aria-modal="true"
//             style={{
//               width: "100%",
//               maxWidth: "480px",
//               maxHeight: "90vh",
//               overflowY: "auto",
//               background: "#ffffff",
//               borderRadius: "22px",
//               boxShadow: "0 25px 80px rgba(0,0,0,0.3)",
//               fontFamily: "Arial, sans-serif",
//               animation: "paymentPopup 0.25s ease-out",
//             }}
//           >
//             <div
//               style={{
//                 padding: "25px 28px",
//                 background: "linear-gradient(135deg, #4338ca, #7c3aed)",
//                 color: "white",
//                 borderRadius: "22px 22px 0 0",
//                 display: "flex",
//                 justifyContent: "space-between",
//                 alignItems: "center",
//               }}
//             >
//               <div>
//                 <div style={{ fontSize: "10px", opacity: 0.85 }}>
//                   {poPaymentTarget?.isSupplierWide ? "SUPPLIER PAYMENT" : "PURCHASE ORDER"}
//                 </div>
//                 <h2
//                   style={{
//                     fontSize: "23px",
//                     fontWeight: "800",
//                     margin: "7px 0 0",
//                   }}
//                 >
//                   Record Payment
//                 </h2>
//                 <p style={{ fontSize: "13px", margin: "6px 0 0", opacity: 0.85 }}>
//                   {poPaymentTarget?.isSupplierWide
//                     ? `Record a payment for ${poPaymentTarget.supplierName}`
//                     : "Enter payment transaction details"}
//                 </p>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => setShowPaymentForm(false)}
//                 disabled={savingPayment}
//                 style={{
//                   border: "1px solid rgba(255,255,255,0.4)",
//                   background: "rgba(255,255,255,0.15)",
//                   color: "white",
//                   width: "36px",
//                   height: "36px",
//                   borderRadius: "10px",
//                   fontSize: "20px",
//                   cursor: "pointer",
//                 }}
//               >
//                 ×
//               </button>
//             </div>

//             <div style={{ padding: "28px" }}>
//               <div style={{ display: "grid", gap: "19px" }}>
//                 <div>
//                   <label style={paymentLabelStyle}>
//                     Payment Amount *
//                   </label>
//                   <div style={{ position: "relative" }}>
//                     <span style={{
//                       position: "absolute",
//                       left: "14px",
//                       top: "13px",
//                       color: "#64748b",
//                       fontWeight: "700",
//                     }}>
//                       ₹
//                     </span>
//                     <input
//                       type="number"
//                       min="1"
//                       value={paymentForm.amount}
//                       onChange={(e) =>
//                         handlePaymentFormChange("amount", e.target.value)
//                       }
//                       placeholder="Enter payment amount"
//                       style={{
//                         ...paymentInputStyle,
//                         paddingLeft: "32px",
//                       }}
//                     />
//                   </div>
//                 </div>

//                 <div>
//                   <label style={paymentLabelStyle}>Payment Date</label>
//                   <input
//                     type="date"
//                     value={paymentForm.paidAt}
//                     onChange={(e) =>
//                       handlePaymentFormChange("paidAt", e.target.value)
//                     }
//                     style={paymentInputStyle}
//                   />
//                 </div>

//                 <div>
//                   <label style={paymentLabelStyle}>Payment Method</label>
//                   <select
//                     value={paymentForm.method}
//                     onChange={(e) =>
//                       handlePaymentFormChange("method", e.target.value)
//                     }
//                     style={paymentInputStyle}
//                   >
//                     {["Cash", "UPI", "Bank Transfer", "Cheque", "Other"].map(
//                       (method) => (
//                         <option key={method} value={method}>
//                           {method}
//                         </option>
//                       )
//                     )}
//                   </select>
//                 </div>

//                 <div>
//                   <label style={paymentLabelStyle}>
//                     Transaction Reference
//                   </label>
//                   <input
//                     value={paymentForm.reference}
//                     onChange={(e) =>
//                       handlePaymentFormChange("reference", e.target.value)
//                     }
//                     placeholder="Enter transaction reference"
//                     style={paymentInputStyle}
//                   />
//                 </div>

//                 <div>
//                   <label style={paymentLabelStyle}>Notes</label>
//                   <textarea
//                     value={paymentForm.notes}
//                     onChange={(e) =>
//                       handlePaymentFormChange("notes", e.target.value)
//                     }
//                     rows={3}
//                     placeholder="Add optional notes..."
//                     style={{
//                       ...paymentInputStyle,
//                       resize: "vertical",
//                     }}
//                   />
//                 </div>
//               </div>

//               <div
//                 style={{
//                   display: "flex",
//                   justifyContent: "flex-end",
//                   gap: "12px",
//                   marginTop: "27px",
//                 }}
//               >
//                 <button
//                   type="button"
//                   onClick={() => setShowPaymentForm(false)}
//                   disabled={savingPayment}
//                   style={{
//                     padding: "12px 20px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "10px",
//                     background: "#f8fafc",
//                     color: "#334155",
//                     fontWeight: "700",
//                     cursor: "pointer",
//                   }}
//                 >
//                   Cancel
//                 </button>

//                 <button
//                   type="button"
//                   onClick={savePoPayment}
//                   disabled={savingPayment}
//                   style={{
//                     padding: "12px 22px",
//                     border: "none",
//                     borderRadius: "10px",
//                     background: savingPayment
//                       ? "#94a3b8"
//                       : "linear-gradient(135deg, #059669, #10b981)",
//                     color: "white",
//                     fontWeight: "800",
//                     cursor: savingPayment ? "not-allowed" : "pointer",
//                     boxShadow: "0 5px 14px rgba(16,185,129,0.25)",
//                   }}
//                 >
//                   {savingPayment ? "Saving..." : "✓ Save Payment"}
//                 </button>
//               </div>
//             </div>
//           </div>

//           <style>{`
//             @keyframes paymentPopup {
//               from {
//                 opacity: 0;
//                 transform: translateY(15px) scale(0.96);
//               }
//               to {
//                 opacity: 1;
//                 transform: translateY(0) scale(1);
//               }
//             }
//           `}</style>
//         </div>
//       )}

//       {/* BULK PAYMENT MODAL */}
//       {showBulkPayment && (
//         <div style={{
//           position: "fixed",
//           inset: 0,
//           background: "rgba(15,23,42,0.55)",
//           display: "flex",
//           justifyContent: "center",
//           alignItems: "center",
//           zIndex: 9999,
//           padding: "20px",
//         }}>
//           <div style={{
//             width: "100%",
//             maxWidth: "720px",
//             maxHeight: "90vh",
//             overflowY: "auto",
//             background: "#fff",
//             borderRadius: "14px",
//             padding: "22px",
//             boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
//           }}>
//             <div style={{
//               display: "flex",
//               justifyContent: "space-between",
//               alignItems: "center",
//               marginBottom: "18px",
//             }}>
//               <div>
//                 <h3 style={{ margin: 0, fontSize: "18px" }}>
//                   Multiple Purchase Order Payment
//                 </h3>
//                 <p style={{
//                   margin: "5px 0 0",
//                   color: "#64748b",
//                   fontSize: "11px",
//                 }}>
//                   Enter one total amount. It will be automatically allocated across the selected orders.
//                 </p>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => setShowBulkPayment(false)}
//                 disabled={savingBulkPayment}
//                 style={{
//                   border: "none",
//                   background: "#f1f5f9",
//                   borderRadius: "7px",
//                   padding: "7px 11px",
//                   cursor: "pointer",
//                 }}
//               >
//                 ✕
//               </button>
//             </div>

//             {(() => {
//               const selected = Object.values(selectedBulkPOs).sort(
//                 (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
//               );

//               const totalSelected = selected.reduce(
//                 (sum, po) => sum + po.totalAmount,
//                 0
//               );

//               const totalBalance = selected.reduce(
//                 (sum, po) => sum + po.balanceAmount,
//                 0
//               );

//               const totalPaying = Number(paymentForm.amount || 0);
//               let remainingPreview = Math.max(0, totalPaying);
//               const previewAllocations = selected.map((po) => {
//                 const allocated = Math.min(
//                   Number(po.balanceAmount || 0),
//                   remainingPreview
//                 );
//                 remainingPreview = Math.max(0, remainingPreview - allocated);
//                 return { ...po, allocatedAmount: allocated };
//               });

            
//   return (
//                 <>
//                   <div style={{ marginBottom: "16px" }}>
//                     <label style={{ fontSize: "11px", fontWeight: "900", color: "#334155" }}>
//                       TOTAL PAYMENT AMOUNT *
//                     </label>
//                     <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px" }}>
//                       <span style={{ fontWeight: "900", color: "#64748b" }}>₹</span>
//                       <input
//                         type="number"
//                         min="0.01"
//                         max={totalBalance}
//                         step="0.01"
//                         value={paymentForm.amount}
//                         onChange={(e) => handlePaymentFormChange("amount", e.target.value)}
//                         placeholder="Enter one total payment amount"
//                         style={{
//                           width: "100%",
//                           boxSizing: "border-box",
//                           padding: "11px 12px",
//                           border: "1px solid #cbd5e1",
//                           borderRadius: "8px",
//                           fontSize: "13px",
//                         }}
//                       />
//                     </div>
//                     <div style={{ fontSize: "10px", color: "#64748b", marginTop: "5px" }}>
//                       Maximum payable: ₹{totalBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
//                     </div>
//                   </div>

//                   <div style={{
//                     display: "grid",
//                     gridTemplateColumns: "1fr 1fr 1fr",
//                     gap: "10px",
//                     marginBottom: "18px",
//                   }}>
//                     {[
//                       ["SELECTED PO TOTAL", totalSelected, "#2563eb"],
//                       ["OUTSTANDING", totalBalance, "#dc2626"],
//                       ["PAYING NOW", totalPaying, "#059669"],
//                     ].map(([label, amount, color]) => (
//                       <div key={label} style={{
//                         padding: "11px",
//                         background: "#f8fafc",
//                         borderRadius: "8px",
//                       }}>
//                         <div style={{
//                           fontSize: "9px",
//                           color: "#64748b",
//                           fontWeight: "800",
//                         }}>
//                           {label}
//                         </div>
//                         <strong style={{
//                           display: "block",
//                           marginTop: "5px",
//                           fontSize: "14px",
//                           color,
//                         }}>
//                           ₹{Number(amount).toLocaleString("en-IN", {
//                             minimumFractionDigits: 2,
//                             maximumFractionDigits: 2,
//                           })}
//                         </strong>
//                       </div>
//                     ))}
//                   </div>

//                   <div style={{
//                     border: "1px solid #e2e8f0",
//                     borderRadius: "9px",
//                     overflow: "hidden",
//                   }}>
//                     <div style={{
//                       display: "grid",
//                       gridTemplateColumns: "1.5fr 1fr 1fr",
//                       padding: "10px",
//                       background: "#f1f5f9",
//                       fontSize: "10px",
//                       fontWeight: "900",
//                       color: "#475569",
//                     }}>
//                       <span>PURCHASE ORDER</span>
//                       <span>OUTSTANDING</span>
//                       <span>ALLOCATED PAYMENT</span>
//                     </div>

//                     {previewAllocations.map((po, index) => (
//                       <div key={po.poKey} style={{
//                         display: "grid",
//                         gridTemplateColumns: "1.5fr 1fr 1fr",
//                         alignItems: "center",
//                         gap: "8px",
//                         padding: "10px",
//                         borderTop: "1px solid #e2e8f0",
//                       }}>
//                         <div>
//                           <strong style={{
//                             fontSize: "11px",
//                             color: "#1e293b",
//                           }}>
//                             {index + 1}. {po.indentNo}
//                           </strong>
//                           <div style={{
//                             fontSize: "9px",
//                             color: "#94a3b8",
//                           }}>
//                             {po.date
//                               ? new Date(po.date).toLocaleDateString("en-GB")
//                               : "-"}
//                           </div>
//                         </div>

//                         <strong style={{
//                           fontSize: "11px",
//                           color: "#dc2626",
//                         }}>
//                           ₹{po.balanceAmount.toLocaleString("en-IN", {
//                             minimumFractionDigits: 2,
//                           })}
//                         </strong>

//                         <strong style={{
//                           fontSize: "11px",
//                           color: "#059669",
//                         }}>
//                           ₹{po.allocatedAmount.toLocaleString("en-IN", {
//                             minimumFractionDigits: 2,
//                             maximumFractionDigits: 2,
//                           })}
//                         </strong>
//                       </div>
//                     ))}
//                   </div>
//                 </>
//               );
//             })()}

//             <div style={{
//               display: "grid",
//               gridTemplateColumns: "1fr 1fr",
//               gap: "12px",
//               marginTop: "18px",
//             }}>
//               <div>
//                 <label style={{ fontSize: "10px", fontWeight: "800" }}>
//                   PAYMENT METHOD
//                 </label>
//                 <select
//                   value={paymentForm.method}
//                   onChange={(e) =>
//                     handlePaymentFormChange("method", e.target.value)
//                   }
//                   style={{
//                     width: "100%",
//                     padding: "9px",
//                     marginTop: "5px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "7px",
//                   }}
//                 >
//                   <option value="UPI">UPI</option>
//                   <option value="Bank Transfer">Bank Transfer</option>
//                   <option value="Cash">Cash</option>
//                   <option value="Cheque">Cheque</option>
//                   <option value="Other">Other</option>
//                 </select>
//               </div>

//               <div>
//                 <label style={{ fontSize: "10px", fontWeight: "800" }}>
//                   PAYMENT DATE
//                 </label>
//                 <input
//                   type="date"
//                   value={paymentForm.paidAt}
//                   onChange={(e) =>
//                     handlePaymentFormChange("paidAt", e.target.value)
//                   }
//                   style={{
//                     width: "100%",
//                     boxSizing: "border-box",
//                     padding: "9px",
//                     marginTop: "5px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "7px",
//                   }}
//                 />
//               </div>

//               <div>
//                 <label style={{ fontSize: "10px", fontWeight: "800" }}>
//                   REFERENCE NUMBER
//                 </label>
//                 <input
//                   value={paymentForm.reference}
//                   onChange={(e) =>
//                     handlePaymentFormChange("reference", e.target.value)
//                   }
//                   placeholder="Transaction / cheque number"
//                   style={{
//                     width: "100%",
//                     boxSizing: "border-box",
//                     padding: "9px",
//                     marginTop: "5px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "7px",
//                   }}
//                 />
//               </div>

//               <div>
//                 <label style={{ fontSize: "10px", fontWeight: "800" }}>
//                   NOTES
//                 </label>
//                 <input
//                   value={paymentForm.notes}
//                   onChange={(e) =>
//                     handlePaymentFormChange("notes", e.target.value)
//                   }
//                   placeholder="Payment notes"
//                   style={{
//                     width: "100%",
//                     boxSizing: "border-box",
//                     padding: "9px",
//                     marginTop: "5px",
//                     border: "1px solid #cbd5e1",
//                     borderRadius: "7px",
//                   }}
//                 />
//               </div>
//             </div>

//             <div style={{
//               display: "flex",
//               justifyContent: "flex-end",
//               gap: "10px",
//               marginTop: "22px",
//             }}>
//               <button
//                 type="button"
//                 onClick={() => setShowBulkPayment(false)}
//                 disabled={savingBulkPayment}
//                 style={{
//                   padding: "10px 16px",
//                   border: "1px solid #cbd5e1",
//                   borderRadius: "7px",
//                   background: "#fff",
//                   cursor: "pointer",
//                   color: "red"
//                 }}
//               >
//                 Cancel
//               </button>

//               <button
//                 type="button"
//                 onClick={saveBulkPayment}
//                 disabled={savingBulkPayment || !Number(paymentForm.amount) || Number(paymentForm.amount) <= 0 || Number(paymentForm.amount) > Object.values(selectedBulkPOs).reduce((sum, po) => sum + Number(po.balanceAmount || 0), 0) + 0.001}
//                 style={{
//                   padding: "10px 20px",
//                   border: "none",
//                   borderRadius: "7px",
//                   background: "#059669",
//                   color: "#fff",
//                   fontWeight: "900",
//                   cursor: "pointer",
//                 }}
//               >
//                 {savingBulkPayment ? "Processing..." : "Confirm Payment"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };




// 24-12-2026









import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { api } from "../api.js";
import { useToast } from "../toast.jsx";
import * as XLSX from "xlsx-js-style";
import {
  Search,
  CheckCircle2,
  PackageCheck,
  History,
  Download,
  Truck,
  Plus,
  Pencil,
  Users,
  BookOpen,
  FileText
} from "lucide-react";

export const PurchaseOrdersPage = () => {
  const { showToast } = useToast();
  const [view, setView] = useState("history");
  // history | create | suppliers | ledgers | bills
  const [searchTerm, setSearchTerm] = useState("");
  
  const [indents, setIndents] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [stockItems, setStockItems] = useState([]);
  const [godowns, setGodowns] = useState([]);
  const [selectedIndentId, setSelectedIndentId] = useState("");
  const [editableItems, setEditableItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPoId, setSelectedPoId] = useState(null);
  const hasAutoSelectedInitialPO = useRef(false);
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [isEditingPO, setIsEditingPO] = useState(false);
  const [editPoNumber, setEditPoNumber] = useState("");
  const [editPoPrices, setEditPoPrices] = useState({});
  const [savingPoEdit, setSavingPoEdit] = useState(false);

  // Reset edit mode whenever the user switches to a different PO
  useEffect(() => {
    setIsEditingPO(false);
    setEditPoNumber("");
    setEditPoPrices({});
  }, [selectedPoId]);

  const startEditingPO = () => {
    if (!activePO) return;
    setEditPoNumber(activePO.poNumber || activePO.invoiceNumber || activePO.indentId?.indentNo || "");

    const initialPrices = {};
    (activePO.items || []).forEach((item, idx) => {
      const key = String(item.stockItemId?._id || item.stockItemId || idx);
      initialPrices[key] = Number(item.unitPrice || 0);
    });

    setEditPoPrices(initialPrices);
    setIsEditingPO(true);
  };

  const cancelEditingPO = () => {
    setIsEditingPO(false);
    setEditPoNumber("");
    setEditPoPrices({});
  };

  const savePoChanges = async () => {
    if (!activePO) return;

    if (!editPoNumber.trim()) {
      return showToast("PO number cannot be empty.", "error");
    }

    try {
      setSavingPoEdit(true);

      const updatedItems = (activePO.items || []).map((item, idx) => {
        const sId = String(item.stockItemId?._id || item.stockItemId || idx);
        const unitPrice = Math.max(0, Number(editPoPrices[sId] ?? item.unitPrice ?? 0));
        return {
          stockItemId: sId,
          unitPrice,
        };
      });

      await api.patch(`/procurement/purchase-orders/${activePO._id}`, {
        poNumber: editPoNumber.trim(),
        items: updatedItems,
      });

      showToast("Purchase Order updated successfully!", "success");
      setIsEditingPO(false);
      await load();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to update Purchase Order.",
        "error"
      );
    } finally {
      setSavingPoEdit(false);
    }
  };

  const emptySupplierForm = {
    name: "",
    contactPerson: "",
    mobile: "",
    email: "",
    address: "",
    gstNumber: "",
    notes: "",
  };

  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [savingSupplier, setSavingSupplier] = useState(false);
  const [selectedLedgerSupplier, setSelectedLedgerSupplier] = useState(null);
  const [supplierLedger, setSupplierLedger] = useState(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [poPaymentTarget, setPoPaymentTarget] = useState(null);
  const [expandedLedgerPOs, setExpandedLedgerPOs] = useState({});
  const [selectedBulkPOs, setSelectedBulkPOs] = useState({});
  const [ledgerDateFilter, setLedgerDateFilter] = useState("all");
  const [ledgerCustomFrom, setLedgerCustomFrom] = useState("");
  const [ledgerCustomTo, setLedgerCustomTo] = useState("");
  const [showBulkPayment, setShowBulkPayment] = useState(false);
  const [savingBulkPayment, setSavingBulkPayment] = useState(false);
  const [billDateFilter, setBillDateFilter] = useState("all");
  const [billCustomFrom, setBillCustomFrom] = useState("");
  const [billCustomTo, setBillCustomTo] = useState("");
  const [showBillGenerator, setShowBillGenerator] = useState(false);
  const [billNumberDraft, setBillNumberDraft] = useState("");
  const [selectedBillItemIds, setSelectedBillItemIds] = useState([]);
  const [savingBill, setSavingBill] = useState(false);

  const emptyPaymentForm = {
    amount: "",
    method: "UPI",
    reference: "",
    notes: "",
    paidAt: new Date().toISOString().slice(0, 10),
  };

  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);

  const openAddSupplier = () => {
    setEditingSupplier(null);
    setSupplierForm({ ...emptySupplierForm });
    setShowSupplierForm(true);
  };

  const openEditSupplier = (supplier) => {
    setEditingSupplier(supplier);

    setSupplierForm({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      mobile: supplier.mobile || "",
      email: supplier.email || "",
      address: supplier.address || "",
      gstNumber: supplier.gstNumber || "",
      notes: supplier.notes || "",
    });

    setShowSupplierForm(true);
  };

  const handleSupplierFormChange = (e) => {
    const { name, value } = e.target;

    setSupplierForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const saveSupplier = async (e) => {
    e.preventDefault();

    if (!supplierForm.name.trim()) {
      return showToast("Supplier name is required", "error");
    }

    try {
      setSavingSupplier(true);
      const payload = { ...supplierForm };

      if (editingSupplier) {
        await api.put(
          `/procurement/suppliers/${editingSupplier._id}`,
          payload
        );
        showToast("Supplier updated successfully", "success");
      } else {
        await api.post("/procurement/suppliers", payload);
        showToast("Supplier added successfully", "success");
      }

      setShowSupplierForm(false);
      setEditingSupplier(null);
      setSupplierForm({ ...emptySupplierForm });

      await load();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to save supplier",
        "error"
      );
    } finally {
      setSavingSupplier(false);
    }
  };

  const toggleSupplierStatus = async (supplier) => {
    try {
      await api.patch(
        `/procurement/suppliers/${supplier._id}/status`,
        { active: supplier.active === false }
      );

      showToast(
        supplier.active === false
          ? "Supplier activated successfully"
          : "Supplier deactivated successfully",
        "success"
      );

      await load();
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to update supplier status",
        "error"
      );
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [indRes, poRes, stockRes, godownRes, supplierRes] =
        await Promise.all([
          api.get("/procurement/purchase-orders/purchased-indents"),
          api.get("/procurement/purchase-orders"),
          api.get("/inventory/stock-items"),
          api.get("/inventory/godowns"),
          api.get("/procurement/suppliers"),
        ]);

      const sortedPOs = (poRes.data || []).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      setIndents(indRes.data || []);
      setStockItems(stockRes.data || []);
      setGodowns(godownRes.data || []);
      setSuppliers(supplierRes.data || []);
      setPurchaseOrders(sortedPOs);
      if (!hasAutoSelectedInitialPO.current && sortedPOs.length > 0) {
        setSelectedPoId(sortedPOs[0]._id);
        hasAutoSelectedInitialPO.current = true;
      }
    } catch (error) {
      showToast("Failed to load records", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  // ==========================================
  // SUPPLIER LEDGER
  // ==========================================

  const openSupplierLedger = async (supplier) => {
    setView("ledgers");
    setSelectedLedgerSupplier(supplier || null);
    setSupplierLedger(null);
    setSelectedBulkPOs({});
    setExpandedLedgerPOs({});
    setLedgerDateFilter("all");
    setLedgerCustomFrom("");
    setLedgerCustomTo("");
    setShowBulkPayment(false);

    if (!supplier?._id) return;

    setLoadingLedger(true);
    try {
      const response = await api.get(
        `/procurement/suppliers/${supplier._id}/ledger`
      );
      setSupplierLedger(response.data);
    } catch (error) {
      showToast(
        error.response?.data?.message || "Failed to load supplier ledger",
        "error"
      );
    } finally {
      setLoadingLedger(false);
    }
  };

  const refreshSupplierLedger = async () => {
    if (!selectedLedgerSupplier) return;

    try {
      const response = await api.get(
        `/procurement/suppliers/${selectedLedgerSupplier._id}/ledger`
      );
      setSupplierLedger(response.data);
    } catch (error) {
      showToast("Failed to refresh supplier ledger", "error");
    }
  };

  const matchesLedgerDateFilter = useCallback(
    (dateValue) => {
      if (ledgerDateFilter === "all") return true;
      if (!dateValue) return false;

      const itemDate = new Date(dateValue);
      if (Number.isNaN(itemDate.getTime())) return false;

      const now = new Date();
      const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0, 0, 0, 0
      );
      const endOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23, 59, 59, 999
      );

      if (ledgerDateFilter === "day") {
        return itemDate >= startOfToday && itemDate <= endOfToday;
      }

      if (ledgerDateFilter === "week") {
        const dayOfWeek = now.getDay();
        const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const startOfWeek = new Date(startOfToday);
        startOfWeek.setDate(startOfToday.getDate() - diffToMonday);
        return itemDate >= startOfWeek && itemDate <= endOfToday;
      }

      if (ledgerDateFilter === "month") {
        const startOfMonth = new Date(
          now.getFullYear(),
          now.getMonth(),
          1,
          0, 0, 0, 0
        );
        return itemDate >= startOfMonth && itemDate <= endOfToday;
      }

      if (ledgerDateFilter === "custom") {
        if (ledgerCustomFrom) {
          const [y, m, d] = ledgerCustomFrom.split("-").map(Number);
          const fromDate = new Date(y, m - 1, d, 0, 0, 0, 0);
          if (itemDate < fromDate) return false;
        }
        if (ledgerCustomTo) {
          const [y, m, d] = ledgerCustomTo.split("-").map(Number);
          const toDate = new Date(y, m - 1, d, 23, 59, 59, 999);
          if (itemDate > toDate) return false;
        }
        return true;
      }

      return true;
    },
    [ledgerDateFilter, ledgerCustomFrom, ledgerCustomTo]
  );

  // ==========================================
  // SUPPLIER PAYMENT
  // ==========================================

  const handlePaymentFormChange = (field, value) => {
    setPaymentForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const openPoPaymentForm = (supplierSummary, purchaseOrderId) => {
    if (!supplierSummary?.supplierId || !purchaseOrderId) {
      showToast("Purchase Order or supplier information is missing.", "error");
      return;
    }

    if (Number(supplierSummary.balanceAmount || 0) <= 0) {
      showToast("This supplier's share of the PO is already fully paid.", "error");
      return;
    }

    setPoPaymentTarget({
      ...supplierSummary,
      purchaseOrderId,
    });

    setPaymentForm({
      ...emptyPaymentForm,
      amount: "",
    });

    setShowPaymentForm(true);
  };

  const openSupplierPaymentForm = (supplier) => {
    if (!supplier?._id) {
      showToast("Supplier information is missing.", "error");
      return;
    }
    setPoPaymentTarget({
      supplierId: supplier._id,
      supplierName: supplier.name || "Supplier",
      isSupplierWide: true,
    });
    setPaymentForm({ ...emptyPaymentForm, amount: "" });
    setShowPaymentForm(true);
  };

  const savePoPayment = async () => {
    try {
      const amount = Number(paymentForm.amount || 0);
      const isSupplierWide = Boolean(poPaymentTarget?.isSupplierWide);
      const balance = Number(poPaymentTarget?.balanceAmount || 0);

      if (!amount || amount <= 0 || !Number.isFinite(amount)) {
        showToast("Enter a valid payment amount.", "error");
        return;
      }

      if (!isSupplierWide && amount > balance + 0.001) {
        showToast(
          `Payment cannot exceed the remaining balance of ₹${balance.toLocaleString("en-IN")}.`,
          "error"
        );
        return;
      }

      setSavingPayment(true);

      const paymentPayload = {
        amount,
        method: paymentForm.method,
        reference: paymentForm.reference,
        notes: paymentForm.notes,
        paidAt: paymentForm.paidAt,
      };
      if (!isSupplierWide) paymentPayload.purchaseOrderId = poPaymentTarget.purchaseOrderId;

      await api.post(
        `/procurement/suppliers/${poPaymentTarget.supplierId}/payments`,
        paymentPayload
      );

      showToast(
        isSupplierWide ? "Supplier payment recorded successfully." : "Purchase Order payment recorded successfully.",
        "success"
      );

      setShowPaymentForm(false);
      setPoPaymentTarget(null);
      setPaymentForm({ ...emptyPaymentForm });

      await load();

      if (selectedLedgerSupplier?._id === poPaymentTarget.supplierId) {
        await refreshSupplierLedger();
      }
    } catch (error) {
      console.error("PO payment error:", error);
      showToast(
        error.response?.data?.message || "Failed to record PO payment.",
        "error"
      );
    } finally {
      setSavingPayment(false);
    }
  };

  // ==========================================
  // BULK PURCHASE ORDER PAYMENT
  // ==========================================

  const toggleBulkPOSelection = (po) => {
    setSelectedBulkPOs((prev) => {
      const updated = { ...prev };
      if (updated[po.poKey]) {
        delete updated[po.poKey];
      } else {
        updated[po.poKey] = po;
      }
      return updated;
    });
  };

  const openBulkPayment = () => {
    const selected = Object.values(selectedBulkPOs);

    if (!selected.length) {
      showToast("Select at least one purchase order.", "info");
      return;
    }

    setPaymentForm({ ...emptyPaymentForm, amount: "" });
    setShowBulkPayment(true);
  };

  const saveBulkPayment = async () => {
    const selected = Object.values(selectedBulkPOs).sort(
      (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
    );
    const totalPayment = Number(paymentForm.amount || 0);
    const selectedBalance = selected.reduce(
      (sum, po) => sum + Number(po.balanceAmount || 0),
      0
    );

    if (!selected.length) {
      showToast("Please select purchase orders.", "error");
      return;
    }

    if (!Number.isFinite(totalPayment) || totalPayment <= 0) {
      showToast("Enter one valid total payment amount.", "error");
      return;
    }

    if (totalPayment > selectedBalance + 0.001) {
      showToast(
        `Payment cannot exceed the combined outstanding balance of ₹${selectedBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}.`,
        "error"
      );
      return;
    }

    let remainingAmount = Math.round(totalPayment * 100) / 100;
    const allocations = selected
      .map((po) => {
        const allocation = Math.min(
          Number(po.balanceAmount || 0),
          remainingAmount
        );
        remainingAmount = Math.round((remainingAmount - allocation) * 100) / 100;
        return { ...po, allocatedAmount: Math.round(allocation * 100) / 100 };
      })
      .filter((po) => po.allocatedAmount > 0);

    try {
      setSavingBulkPayment(true);

      for (const po of allocations) {
        const targetSupplierId = po.supplierId || selectedLedgerSupplier?._id;
        await api.post(
          `/procurement/suppliers/${targetSupplierId}/payments`,
          {
            amount: po.allocatedAmount,
            method: paymentForm.method,
            reference: paymentForm.reference,
            notes: paymentForm.notes,
            paidAt: paymentForm.paidAt,
            purchaseOrderId: po.purchaseOrderId,
          }
        );
      }

      showToast(
        `₹${totalPayment.toLocaleString("en-IN", { maximumFractionDigits: 2 })} recorded across ${allocations.length} purchase order(s).`,
        "success"
      );

      setShowBulkPayment(false);
      setSelectedBulkPOs({});
      setPaymentForm({ ...emptyPaymentForm });
      await load();
      if (selectedLedgerSupplier?._id) {
        await refreshSupplierLedger();
      }
    } catch (error) {
      console.error("Bulk payment error:", error);
      showToast(
        error.response?.data?.message ||
          "Bulk payment could not be completed fully. Refresh the ledger before retrying to avoid duplicate entries.",
        "error"
      );
      await load();
      if (selectedLedgerSupplier?._id) {
        await refreshSupplierLedger();
      }
    } finally {
      setSavingBulkPayment(false);
    }
  };

  const getStockDetails = useCallback((id) => {
    const item = stockItems.find(s => s._id === id);
    if (!item) return { name: "Unknown Item", unit: "units", group: "General" };

    const unitSymbol = item.unitId?.symbol || item.unit || "units";
    const groupName = item.stockGroupId?.name || "General";
    
    return {
      name: item.name,
      unit: unitSymbol,
      group: groupName
    };
  }, [stockItems]);

  // History filters are independent from the Bills and Ledger date filters.
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [historyDateFilter, setHistoryDateFilter] = useState("all");
  const [historyCustomFrom, setHistoryCustomFrom] = useState("");
  const [historyCustomTo, setHistoryCustomTo] = useState("");

  const getPOBillingStatus = useCallback((po) => {
    const totalIds = new Set((po.items || []).map((item) =>
      String(item.stockItemId?._id || item.stockItemId || "")
    ).filter(Boolean));
    const billedIds = new Set((po.generatedBills || []).flatMap((bill) =>
      (bill.items || []).map((item) => String(item.stockItemId?._id || item.stockItemId || ""))
    ).filter(Boolean));
    const billed = [...totalIds].filter((id) => billedIds.has(id)).length;
    if (billed === 0) return "not-generated";
    if (totalIds.size > 0 && billed >= totalIds.size) return "generated";
    return "partial";
  }, []);

  const filteredPOs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return purchaseOrders.filter((po) => {
      const number = String(po.poNumber || po.invoiceNumber || po.indentId?.indentNo || "").toLowerCase();
      const matchesSearch = !term || number.includes(term);
      const status = getPOBillingStatus(po);
      const matchesStatus = historyStatusFilter === "all" || status === historyStatusFilter;
      const rawDate = po.receivedAt || po.createdAt;
      const poDate = rawDate ? new Date(rawDate) : null;
      let matchesDate = true;
      if (historyDateFilter !== "all") {
        if (!poDate || Number.isNaN(poDate.getTime())) matchesDate = false;
        else if (historyDateFilter === "day") matchesDate = poDate >= today;
        else if (historyDateFilter === "week") matchesDate = poDate >= weekStart;
        else if (historyDateFilter === "month") matchesDate = poDate >= monthStart;
        else if (historyDateFilter === "custom") {
          if (historyCustomFrom) {
            const [y, m, d] = historyCustomFrom.split("-").map(Number);
            matchesDate = matchesDate && poDate >= new Date(y, m - 1, d);
          }
          if (historyCustomTo) {
            const [y, m, d] = historyCustomTo.split("-").map(Number);
            matchesDate = matchesDate && poDate <= new Date(y, m - 1, d, 23, 59, 59, 999);
          }
          if (!historyCustomFrom && !historyCustomTo) matchesDate = true;
        }
      }
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [purchaseOrders, searchTerm, historyStatusFilter, historyDateFilter, historyCustomFrom, historyCustomTo, getPOBillingStatus]);

  const filteredSuppliers = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return suppliers.filter((supplier) =>
      [
        supplier.name,
        supplier.contactPerson,
        supplier.mobile,
        supplier.email,
        supplier.gstNumber,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [suppliers, searchTerm]);

  const activePO = useMemo(() => 
    purchaseOrders.find(p => p._id === selectedPoId), 
  [selectedPoId, purchaseOrders]);

  const isAdminCreatedPO =
    Boolean(activePO?.indentId?._id) &&
    (!Array.isArray(activePO.indentId.sourceRequestIds) ||
      activePO.indentId.sourceRequestIds.length === 0);

  const pendingIntakeIndents = useMemo(() => {
    const completedIndentIds = new Set(
      purchaseOrders.map(po =>
        String(po.indentId?._id || po.indentId || "")
      )
    );

    return indents.filter(indent =>
      !completedIndentIds.has(String(indent._id))
    );
  }, [indents, purchaseOrders]);

  const historyGodowns = useMemo(() => {
    const map = new Map();

    (activePO?.items || []).forEach((item) => {
      (item.godownQuantities || []).forEach((entry) => {
        const id = String(entry.godownId?._id || entry.godownId || "");
        if (!id) return;

        const matchedGodown = godowns.find(
          (g) => String(g._id) === id
        );

        map.set(id, {
          id,
          name:
            entry.godownId?.name ||
            matchedGodown?.name ||
            "Unknown Godown",
        });
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [activePO, godowns]);

  const historyGodownValuations = useMemo(() => {
    return historyGodowns.map((godown) => {
      let intakeAmount = 0;
      let receivedAmount = 0;

      (activePO?.items || []).forEach((item) => {
        const allocation = (item.godownQuantities || []).find(
          (entry) =>
            String(entry.godownId?._id || entry.godownId || "") === godown.id
        );

        const unitPrice = Number(item.unitPrice || 0);
        const intakeQty = Number(allocation?.approvedQty || 0);
        const receivedQty = Number(allocation?.receivedQty || 0);

        intakeAmount += intakeQty * unitPrice;
        receivedAmount += receivedQty * unitPrice;
      });

      return {
        ...godown,
        intakeAmount,
        receivedAmount,
      };
    });
  }, [activePO, historyGodowns, isAdminCreatedPO]);

  const totalReceivedAmount = historyGodownValuations.reduce(
    (sum, godown) => sum + godown.receivedAmount,
    0
  );

  const totalValuationAmount = Number(activePO?.totalAmount || 0);

  const isTotalReceivedMatching =
    Math.abs(totalReceivedAmount - totalValuationAmount) < 0.01;

  const downloadExcel = () => {
    if (!activePO) return;
    const poNumberForExport =
      activePO.poNumber ||
      activePO.invoiceNumber ||
      activePO.indentId?.indentNo ||
      "N/A";

    const orderDate = new Date(
      activePO.receivedAt || activePO.createdAt
    ).toLocaleDateString("en-GB");

    const totalValuation = Number(activePO.totalAmount || 0);

    const godownTotals = historyGodowns.map((godown) => ({
      ...godown,
      intakeAmount: 0,
      receivedAmount: 0,
    }));

    const tableHeaders = [
      "PRODUCT",
      "GROUP",
      ...historyGodowns.map((godown) => godown.name),
      "SUBTOTAL",
    ];

    const rows = [];
    let totalReceived = 0;

    (activePO.items || []).forEach((item) => {
      const details = getStockDetails(
        item.stockItemId?._id || item.stockItemId
      );

      const unitPrice = Number(item.unitPrice || 0);

      const row = [
        `${details.name}\nRate: ₹${unitPrice} / ${details.unit}`,
        details.group,
      ];

      historyGodowns.forEach((godown, index) => {
        const allocation = (item.godownQuantities || []).find(
          (entry) =>
            String(entry.godownId?._id || entry.godownId || "") ===
            godown.id
        );

        const intakeQty = Number(allocation?.approvedQty || 0);
        const receivedQty = Number(allocation?.receivedQty || 0);

        const intakeValue = intakeQty * unitPrice;
        const receivedValue = receivedQty * unitPrice;

        godownTotals[index].intakeAmount += intakeValue;
        godownTotals[index].receivedAmount += receivedValue;

        totalReceived += receivedValue;

        row.push(receivedQty);
      });

      row.push(Number(item.amount || 0));
      rows.push(row);
    });

    const excelRows = [
      ["ORDER RECEIVED", orderDate],
      ["TOTAL VALUATION", totalValuation],
      ["TOTAL RECEIVED", totalReceived],
      [],
      ["GODOWN-WISE VALUATION"],
      ["GODOWN", "INTAKE VALUE", "RECEIVED VALUE"],
      ...godownTotals.map((godown) => [
        godown.name,
        godown.intakeAmount,
        godown.receivedAmount,
      ]),
      [],
      ["PURCHASE ORDER DETAILS"],
      tableHeaders,
      ...rows,
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(excelRows);

    worksheet["!cols"] = [
      { wch: 32 },
      { wch: 18 },
      ...historyGodowns.map(() => ({ wch: 15 })),
      { wch: 18 },
    ];

    worksheet["!rows"] = excelRows.map((row) => {
      if (!row || row.length === 0) return { hpt: 10 };
      if (typeof row[0] === "string" && row[0].includes("Rate:")) return { hpt: 38 };
      if (row[0] === "PURCHASE ORDER DETAILS" || row[0] === "GODOWN-WISE VALUATION") return { hpt: 24 };
      if (row.includes("PRODUCT")) return { hpt: 28 };
      return { hpt: 22 };
    });

    const lastColumn = tableHeaders.length - 1;

    worksheet["!merges"] = [
      { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } },
      { s: { r: 9, c: 0 }, e: { r: 9, c: lastColumn } },
    ];

    worksheet["!autofilter"] = {
      ref: `A11:${XLSX.utils.encode_col(lastColumn)}${11 + rows.length}`,
    };

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Purchase Order History");

    XLSX.writeFile(
      workbook,
      `PO_${poNumberForExport !== "N/A" ? poNumberForExport : activePO._id}.xlsx`
    );
  };

  useEffect(() => {
    if (selectedIndentId) {
      const indent = indents.find((i) => i._id === selectedIndentId);
      if (indent?.items) {
        setEditableItems(indent.items.map((it) => {
          const sId = it.stockItemId?._id || it.stockItemId;
          const details = getStockDetails(sId);

          const godownQuantities = (it.godownQuantities || [])
            .filter(
              (entry) =>
                entry.godownId &&
                Number(entry.approvedQty || 0) > 0
            )
            .map((entry) => ({
              godownId: entry.godownId?._id || entry.godownId,
              godownName: entry.godownId?.name || "Unknown Godown",
              approvedQty: Number(entry.approvedQty || 0),
              initialQty: Number(entry.approvedQty || 0),
            }));

          const stockItem = stockItems.find(
            (s) => String(s._id) === String(sId)
          );

          return {
            stockItemId: sId,
            name: details.name,
            unit: details.unit,
            group: details.group,
            defaultSupplierId:
              stockItem?.defaultSupplierId?._id ||
              stockItem?.defaultSupplierId ||
              "",
            defaultSupplierName:
              stockItem?.defaultSupplierId?.name || "Not assigned",
            supplierId:
              selectedSupplierId ||
              stockItem?.defaultSupplierId?._id ||
              stockItem?.defaultSupplierId ||
              "",
            orderedQty: godownQuantities.reduce(
              (sum, entry) => sum + entry.approvedQty,
              0
            ),
            unitPrice: Number(it.unitPrice || 0),
            godownQuantities,
          };
        }));
      }
    } else {
      setEditableItems([]);
    }
  }, [selectedIndentId, indents, getStockDetails, stockItems]);

  const updateItemSupplier = (itemIndex, supplierId) => {
    setEditableItems((prev) =>
      prev.map((item, index) =>
        index === itemIndex ? { ...item, supplierId } : item
      )
    );
  };

  const handleDefaultSupplierChange = (supplierId) => {
    setSelectedSupplierId(supplierId);
    setEditableItems((prev) =>
      prev.map((item) => ({ ...item, supplierId }))
    );
  };

  const updateGodownQty = (itemIndex, godownId, value) => {
    setEditableItems((prev) => {
      const newItems = [...prev];
      const item = { ...newItems[itemIndex] };

      const updatedGodowns = (item.godownQuantities || []).map((entry) => {
        if (String(entry.godownId) === String(godownId)) {
          return {
            ...entry,
            approvedQty: value === "" ? "" : value,
          };
        }
        return entry;
      });

      item.godownQuantities = updatedGodowns;
      item.orderedQty = updatedGodowns.reduce(
        (sum, entry) => sum + (Number(entry.approvedQty) || 0),
        0
      );

      newItems[itemIndex] = item;
      return newItems;
    });
  };

  const createPO = async () => {
    if (!selectedIndentId) {
      return showToast("Select an indent", "info");
    }
    if (!poNumber.trim()) {
      return showToast(
        "Please enter a PO number before creating the purchase order.",
        "error"
      );
    }
    if (!selectedSupplierId) {
      return showToast(
        "Please select a default supplier before creating the purchase order.",
        "error"
      );
    }

    const missingSupplierItem = editableItems.find(
      (item) => !(item.supplierId || selectedSupplierId || item.defaultSupplierId)
    );

    if (missingSupplierItem) {
      return showToast(
        `Please select a supplier for ${missingSupplierItem.name}.`,
        "error"
      );
    }

    try {
      setLoading(true);

      const totalAmount = editableItems.reduce((sum, item) => {
        const qty = (item.godownQuantities || []).reduce(
          (total, entry) => total + Number(entry.approvedQty || 0),
          0
        );
        return sum + qty * Number(item.unitPrice || 0);
      }, 0);

      const payload = {
        indentId: selectedIndentId,
        supplierId: selectedSupplierId || null,
        poNumber: poNumber.trim(),
        items: editableItems.map((item) => {
          const orderedQty = (item.godownQuantities || []).reduce(
            (sum, entry) => sum + Number(entry.approvedQty || 0),
            0
          );
          const unitPrice = Number(item.unitPrice || 0);

          return {
            stockItemId: item.stockItemId,
            supplierId: item.supplierId || selectedSupplierId || item.defaultSupplierId,
            orderedQty,
            unitPrice,
            amount: orderedQty * unitPrice,
            godownQuantities: item.godownQuantities.map((entry) => ({
              godownId: entry.godownId,
              approvedQty: Number(entry.approvedQty || 0),
            })),
          };
        }),
        totalAmount,
        receivedAt: new Date().toISOString(),
      };

      const response = await api.post("/procurement/purchase-orders", payload);
      const createdPoId = response.data?._id || response.data?.purchaseOrder?._id;
      if (createdPoId) {
        setSelectedPoId(createdPoId);
      }

      showToast("Purchase Order created successfully!", "success");

      setSelectedIndentId("");
      setSelectedSupplierId("");
      setPoNumber("");
      setEditableItems([]);
      setView("history");

      await load();
    } catch (e) {
      showToast("Error creating PO", "error");
    } finally {
      setLoading(false);
    }
  };

  const intakeGodowns = useMemo(() => {
    const map = new Map();

    editableItems.forEach((item) => {
      (item.godownQuantities || []).forEach((entry) => {
        if (entry.godownId) {
          const id = String(entry.godownId);
          map.set(id, {
            id,
            name: entry.godownName,
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [editableItems]);

  const overallApprovedQty = useMemo(
    () =>
      editableItems.reduce(
        (sum, item) => sum + Number(item.orderedQty || 0),
        0
      ),
    [editableItems]
  );

  const overallIntakeTotal = useMemo(
    () =>
      editableItems.reduce(
        (sum, item) =>
          sum + Number(item.orderedQty || 0) * Number(item.unitPrice || 0),
        0
      ),
    [editableItems]
  );

  const godownAmountTotals = useMemo(
    () =>
      intakeGodowns.map((godown) => {
        const amount = editableItems.reduce((sum, item) => {
          const entry = (item.godownQuantities || []).find(
            (g) => String(g.godownId) === godown.id
          );
          return sum + Number(entry?.approvedQty || 0) * Number(item.unitPrice || 0);
        }, 0);

        return {
          ...godown,
          amount,
        };
      }),
    [intakeGodowns, editableItems]
  );

  // Split each Purchase Order by supplier so multi-supplier POs appear as separate supplier ledger rows
  const allLedgerPOs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const entries = [];

    purchaseOrders
      .filter((po) => matchesLedgerDateFilter(po.receivedAt || po.createdAt))
      .forEach((po) => {
        const invoiceNo =
          po.poNumber ||
          po.invoiceNumber ||
          po.indentId?.indentNo ||
          `PO-${po._id.slice(-4).toUpperCase()}`;

        const poDate = po.receivedAt || po.createdAt;
        const poTotalAmount = Number(po.totalAmount || 0);
        const poPaidAmount = Number(po.paidAmount || 0);
        const poBalanceAmount =
          po.balanceAmount !== undefined && po.balanceAmount !== null
            ? Math.max(0, Number(po.balanceAmount))
            : Math.max(0, poTotalAmount - poPaidAmount);

        const defaultSupplierId = String(
          po.supplierId?._id || po.supplierId || ""
        );
        const defaultSupplierName =
          po.supplierId?.name ||
          suppliers.find((s) => String(s._id) === defaultSupplierId)?.name ||
          "Unassigned Supplier";

        const supplierSummaries = po.supplierPaymentSummary || [];

        // Group items by supplier
        const supplierGroups = new Map();

        // Seed groups from supplierPaymentSummary so suppliers with payment records always appear
        supplierSummaries.forEach((summary) => {
          const sId = String(summary.supplierId || "");
          if (!sId) return;
          const matchedSupplier = suppliers.find((s) => String(s._id) === sId);
          supplierGroups.set(sId, {
            supplierId: sId,
            supplierName:
              summary.supplierName ||
              matchedSupplier?.name ||
              "Unknown Supplier",
            summary,
            items: [],
          });
        });

        // Bucket each PO item under its assigned supplier
        (po.items || []).forEach((item, idx) => {
          const sId = item.stockItemId?._id || item.stockItemId;
          const details = getStockDetails(sId);

          const itemSupplierId = String(
            item.supplierId?._id ||
              item.supplierId ||
              defaultSupplierId ||
              "unassigned"
          );

          const matchedSupplier = suppliers.find(
            (s) => String(s._id) === itemSupplierId
          );

          const itemSupplierName =
            item.supplierId?.name ||
            matchedSupplier?.name ||
            (itemSupplierId === defaultSupplierId
              ? defaultSupplierName
              : "Unassigned Supplier");

          const qty =
            Number(item.orderedQty || 0) ||
            (item.godownQuantities || []).reduce(
              (sum, entry) => sum + Number(entry.approvedQty || 0),
              0
            );
          const unitPrice = Number(item.unitPrice || 0);
          const amount =
            item.amount !== undefined && item.amount !== null
              ? Number(item.amount)
              : qty * unitPrice;

          if (!supplierGroups.has(itemSupplierId)) {
            supplierGroups.set(itemSupplierId, {
              supplierId: itemSupplierId === "unassigned" ? "" : itemSupplierId,
              supplierName: itemSupplierName,
              summary: null,
              items: [],
            });
          }

          supplierGroups.get(itemSupplierId).items.push({
            key: item._id || `${po._id}-${itemSupplierId}-item-${idx}`,
            productName: item.stockItemId?.name || details.name,
            unit: details.unit,
            supplierName: itemSupplierName,
            quantity: qty,
            unitPrice,
            amount,
          });
        });

        // Fallback if a PO has no items and no supplierPaymentSummary
        if (supplierGroups.size === 0) {
          supplierGroups.set(defaultSupplierId || "unassigned", {
            supplierId: defaultSupplierId,
            supplierName: defaultSupplierName,
            summary: null,
            items: [],
          });
        }

        const isSingleSupplier = supplierGroups.size === 1;

        supplierGroups.forEach((group, groupKey) => {
          const itemsSubtotal = group.items.reduce(
            (sum, it) => sum + Number(it.amount || 0),
            0
          );

          const totalAmount =
            group.summary?.poAmount !== undefined && group.summary?.poAmount !== null
              ? Number(group.summary.poAmount)
              : isSingleSupplier
              ? poTotalAmount
              : itemsSubtotal;

          const paidAmount =
            group.summary?.paidAmount !== undefined && group.summary?.paidAmount !== null
              ? Number(group.summary.paidAmount)
              : isSingleSupplier
              ? poPaidAmount
              : 0;

          const balanceAmount =
            group.summary?.balanceAmount !== undefined && group.summary?.balanceAmount !== null
              ? Math.max(0, Number(group.summary.balanceAmount))
              : isSingleSupplier
              ? poBalanceAmount
              : Math.max(0, totalAmount - paidAmount);

          entries.push({
            poKey: `${po._id}::${groupKey}`,
            purchaseOrderId: String(po._id),
            indentNo: invoiceNo,
            date: poDate,
            supplierId: group.supplierId,
            supplierName: group.supplierName,
            totalAmount,
            paidAmount,
            balanceAmount,
            items: group.items,
            isMultiSupplierPO: supplierGroups.size > 1,
          });
        });
      });

    return entries
      .filter((entry) => {
        if (
          selectedLedgerSupplier?._id &&
          String(entry.supplierId) !== String(selectedLedgerSupplier._id)
        ) {
          return false;
        }
        if (!term) return true;
        return (
          entry.indentNo.toLowerCase().includes(term) ||
          entry.supplierName.toLowerCase().includes(term) ||
          entry.items.some((it) => it.productName.toLowerCase().includes(term))
        );
      })
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [
    purchaseOrders,
    matchesLedgerDateFilter,
    selectedLedgerSupplier,
    searchTerm,
    suppliers,
    getStockDetails,
  ]);

  // ==========================================
  // GENERATED BILL REGISTER. Previous prices are compared for the same supplier and product.
  // ==========================================
  const allVendorBills = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const priceHistory = new Map();
    const vendors = new Map();
    const orderedPOs = [...purchaseOrders].sort((a, b) => new Date(a.receivedAt || a.createdAt || 0) - new Date(b.receivedAt || b.createdAt || 0));

    orderedPOs.forEach((po) => {
      const poBills = Array.isArray(po.generatedBills) ? po.generatedBills : [];
      poBills.forEach((generatedBill, billIndex) => {
        const vendorGroups = new Map();
        (generatedBill.items || []).forEach((billItem, itemIndex) => {
          const stockItemId = String(billItem.stockItemId?._id || billItem.stockItemId || "");
          const poItem = (po.items || []).find((row) => String(row.stockItemId?._id || row.stockItemId) === stockItemId);
          const supplierId = String(billItem.supplierId?._id || billItem.supplierId || poItem?.supplierId?._id || poItem?.supplierId || po.supplierId?._id || po.supplierId || "unassigned");
          const supplier = suppliers.find((entry) => String(entry._id) === supplierId);
          const vendorName = billItem.supplierId?.name || poItem?.supplierId?.name || supplier?.name || po.supplierId?.name || "Unassigned Supplier";
          const details = getStockDetails(stockItemId);
          const quantity = Number(billItem.orderedQty || 0);
          const unitPrice = Number(billItem.unitPrice || 0);
          const amount = Number(billItem.amount ?? quantity * unitPrice);
          // Compare against the most recent purchase of this stock item from ANY supplier.
          // Keep vendorName in the history entry so the previous supplier is visible in the register.
          const priceHistoryKey = stockItemId;
          const previous = priceHistory.get(priceHistoryKey) || null;
          if (!vendorGroups.has(supplierId)) vendorGroups.set(supplierId, { supplierId, vendorName, items: [], total: 0 });
          vendorGroups.get(supplierId).items.push({ key: `${po._id}-${billIndex}-${itemIndex}`, stockItemId, productName: billItem.stockItemId?.name || details.name, quantity, unit: details.unit, unitPrice, amount, oldPrice: previous?.unitPrice ?? null, oldVendorName: previous?.vendorName || "", priceChange: !previous ? "new" : unitPrice > previous.unitPrice ? "up" : unitPrice < previous.unitPrice ? "down" : "same" });
          vendorGroups.get(supplierId).total += amount;
          priceHistory.set(priceHistoryKey, { unitPrice, vendorName });
        });

        vendorGroups.forEach((group) => {
          const vendorKey = group.supplierId || "unassigned";
          if (!vendors.has(vendorKey)) vendors.set(vendorKey, { supplierId: group.supplierId, vendorName: group.vendorName, bills: [], total: 0, paid: 0, balance: 0 });
          const vendor = vendors.get(vendorKey);
          const supplierSummary = (po.supplierPaymentSummary || []).find((row) => String(row.supplierId || "") === String(group.supplierId || ""));
          const supplierPoAmount = Number(supplierSummary?.poAmount || group.total);
          const supplierPaid = Number(supplierSummary?.paidAmount || 0);
          const allocatedPaid = supplierPoAmount > 0 ? Math.min(group.total, supplierPaid * (group.total / supplierPoAmount)) : 0;
          const balance = Math.max(0, group.total - allocatedPaid);
          vendor.bills.push({ key: `${po._id}-${generatedBill._id || billIndex}-${vendorKey}`, purchaseOrderId: String(po._id), supplierId: group.supplierId, supplierName: group.vendorName, invoiceNumber: generatedBill.billNumber, poNumber: po.poNumber || po.invoiceNumber || po.indentId?.indentNo || `PO-${String(po._id).slice(-4).toUpperCase()}`, date: generatedBill.generatedAt || po.receivedAt || po.createdAt, items: group.items, total: group.total, paid: allocatedPaid, balance, paymentStatus: balance <= 0.005 ? "Paid" : allocatedPaid > 0.005 ? "Partially Paid" : "Unpaid" });
          vendor.total += group.total; vendor.paid += allocatedPaid; vendor.balance += balance;
        });
      });
    });

    return [...vendors.values()].map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => {
      const date = bill.date ? new Date(bill.date) : null;
      if (billDateFilter !== "all") {
        if (!date || Number.isNaN(date.getTime())) return false;
        const now = new Date(); const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()); const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        if (billDateFilter === "day" && (date < startToday || date > endToday)) return false;
        if (billDateFilter === "week") { const start = new Date(startToday); start.setDate(start.getDate() - ((now.getDay() + 6) % 7)); if (date < start || date > endToday) return false; }
        if (billDateFilter === "month" && (date < new Date(now.getFullYear(), now.getMonth(), 1) || date > endToday)) return false;
        if (billDateFilter === "custom") { if (billCustomFrom) { const [y,m,d] = billCustomFrom.split("-").map(Number); if (date < new Date(y,m-1,d)) return false; } if (billCustomTo) { const [y,m,d] = billCustomTo.split("-").map(Number); if (date > new Date(y,m-1,d,23,59,59,999)) return false; } }
      }
      return !term || String(bill.invoiceNumber || "").toLowerCase().includes(term) || String(bill.poNumber || "").toLowerCase().includes(term) || vendor.vendorName.toLowerCase().includes(term) || bill.items.some((line) => line.productName.toLowerCase().includes(term));
    }) })).map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum,bill)=>sum+bill.total,0), paid: vendor.bills.reduce((sum,bill)=>sum+bill.paid,0), balance: vendor.bills.reduce((sum,bill)=>sum+bill.balance,0) })).filter((vendor)=>vendor.bills.length).sort((a,b)=>a.vendorName.localeCompare(b.vendorName));
  }, [purchaseOrders, suppliers, searchTerm, getStockDetails, billDateFilter, billCustomFrom, billCustomTo]);

  // Bills contains only invoices with no recorded payment; Payments contains partially-paid and fully-paid invoices.
  const vendorBills = useMemo(
    () => allVendorBills.map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => bill.paid <= 0.005) }))
      .map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum, bill) => sum + bill.total, 0), paid: vendor.bills.reduce((sum, bill) => sum + bill.paid, 0), balance: vendor.bills.reduce((sum, bill) => sum + bill.balance, 0) }))
      .filter((vendor) => vendor.bills.length),
    [allVendorBills]
  );
  const paymentBills = useMemo(
    () => allVendorBills.map((vendor) => ({ ...vendor, bills: vendor.bills.filter((bill) => bill.paid > 0.005) }))
      .map((vendor) => ({ ...vendor, total: vendor.bills.reduce((sum, bill) => sum + bill.total, 0), paid: vendor.bills.reduce((sum, bill) => sum + bill.paid, 0), balance: vendor.bills.reduce((sum, bill) => sum + bill.balance, 0) }))
      .filter((vendor) => vendor.bills.length),
    [allVendorBills]
  );
  const displayedBills = view === "payments" ? paymentBills : vendorBills;
  const billsGrandTotal = useMemo(
    () => displayedBills.reduce((sum, vendor) => sum + vendor.total, 0),
    [displayedBills]
  );

  const exportVendorBillsToExcel = () => {
    // The Bills and Payments exports share the same 10-column register layout.
    const headers = [
      "VENDOR NAME",
      "BILL NO",
      "PO NO",
      "DATE",
      "ITEM",
      "QTY",
      "PRICE",
      "TOTAL",
      "CHANGE",
      "OLD PRICE",
    ];

    const excelRows = [headers];
    const merges = [];
    const vendorTotalRows = [];
    let grandTotal = 0;
    let lastDetailRow = 0;

    displayedBills.forEach((vendor) => {
      const vendorStartRow = excelRows.length;
      let vendorDetailCount = 0;

      (vendor.bills || []).forEach((bill) => {
        const items = bill.items || [];
        const billStartRow = excelRows.length;

        if (items.length) {
          items.forEach((line, lineIndex) => {
            const changeLabel =
              line.priceChange === "up" ? "▲ UP" :
              line.priceChange === "down" ? "▼ DOWN" :
              line.priceChange === "same" ? "● SAME" : "NEW";

            excelRows.push([
              vendorDetailCount === 0 ? vendor.vendorName : "",
              lineIndex === 0 ? (bill.invoiceNumber || "") : "",
              lineIndex === 0 ? (bill.poNumber || "") : "",
              lineIndex === 0 && bill.date
                ? new Date(bill.date).toLocaleDateString("en-GB")
                : "",
              line.productName || "",
              `${Number(line.quantity || 0).toLocaleString("en-IN")} ${line.unit || ""}`.trim(),
              Number(line.unitPrice || 0),
              Number(line.amount || 0),
              changeLabel,
              line.oldPrice === null || line.oldPrice === undefined
                ? ""
                : Number(line.oldPrice),
            ]);
            vendorDetailCount += 1;
          });

          // Merge bill-level details vertically when a bill contains multiple items.
          const billEndRow = excelRows.length - 1;
          if (billEndRow > billStartRow) {
            [1, 2, 3].forEach((column) => {
              merges.push({
                s: { r: billStartRow, c: column },
                e: { r: billEndRow, c: column },
              });
            });
          }
        } else {
          excelRows.push([
            vendorDetailCount === 0 ? vendor.vendorName : "",
            bill.invoiceNumber || "",
            bill.poNumber || "",
            bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : "",
            "No line items",
            "",
            "",
            Number(bill.total || 0),
            "",
            "",
          ]);
          vendorDetailCount += 1;
        }
      });

      const vendorEndRow = excelRows.length - 1;
      if (vendorDetailCount > 1) {
        merges.push({
          s: { r: vendorStartRow, c: 0 },
          e: { r: vendorEndRow, c: 0 },
        });
      }

      // Vendor total row follows that vendor's bill details.
      const vendorTotalRow = excelRows.length;
      excelRows.push(["", "", "", "", "", "", "BILL TOTAL", Number(vendor.total || 0), "", ""]);
      vendorTotalRows.push(vendorTotalRow);
      grandTotal += Number(vendor.total || 0);
      lastDetailRow = vendorEndRow;
    });

    const grandTotalRow = excelRows.length;
    excelRows.push(["", "", "", "", "", "", "GRAND TOTAL", grandTotal, "", ""]);

    const worksheet = XLSX.utils.aoa_to_sheet(excelRows);
    worksheet["!cols"] = [
      { wch: 24 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 24 },
      { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 14 },
    ];
    worksheet["!rows"] = excelRows.map((row, index) => ({
      hpt: index === 0 ? 26 : (index === grandTotalRow || vendorTotalRows.includes(index) ? 22 : 21),
    }));
    worksheet["!merges"] = merges;
    worksheet["!freeze"] = { xSplit: 0, ySplit: 1 };
    if (lastDetailRow >= 1) {
      worksheet["!autofilter"] = {
        ref: `A1:J${lastDetailRow + 1}`,
      };
    }

    // Cell styles are written by xlsx-js-style (the styled SheetJS-compatible build).
    const range = XLSX.utils.decode_range(worksheet["!ref"]);
    for (let row = range.s.r; row <= range.e.r; row += 1) {
      for (let column = range.s.c; column <= range.e.c; column += 1) {
        const address = XLSX.utils.encode_cell({ r: row, c: column });
        if (!worksheet[address]) worksheet[address] = { t: "s", v: "" };
        worksheet[address].s = {
          alignment: { horizontal: "center", vertical: "center", wrapText: true },
          border: {
            top: { style: "thin", color: { rgb: "404040" } },
            bottom: { style: "thin", color: { rgb: "404040" } },
            left: { style: "thin", color: { rgb: "404040" } },
            right: { style: "thin", color: { rgb: "404040" } },
          },
          font: { name: "Calibri", sz: 11, color: { rgb: "000000" } },
        };

        if (row === 0) {
          worksheet[address].s = {
            ...worksheet[address].s,
            fill: { patternType: "solid", fgColor: { rgb: "C4B6D9" } },
            font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "000000" } },
          };
        } else if (vendorTotalRows.includes(row)) {
          worksheet[address].s = {
            ...worksheet[address].s,
            font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "4F86C6" } },
          };
        } else if (row === grandTotalRow) {
          worksheet[address].s = {
            ...worksheet[address].s,
            font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "E00000" } },
          };
        }
      }
    }

    // Highlight the total labels and amounts in the same positions as the reference sheet.
    vendorTotalRows.forEach((row) => {
      ["G", "H"].forEach((column) => {
        const cell = worksheet[`${column}${row + 1}`];
        if (cell) cell.s = { ...cell.s, font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "4F86C6" } } };
      });
    });
    ["G", "H"].forEach((column) => {
      const cell = worksheet[`${column}${grandTotalRow + 1}`];
      if (cell) cell.s = { ...cell.s, font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "E00000" } } };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      view === "payments" ? "Vendor Payments" : "Unpaid Bills"
    );
    XLSX.writeFile(
      workbook,
      `${view === "payments" ? "Vendor_Payments" : "Unpaid_Bills"}_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const paymentLabelStyle = {
    display: "block",
    marginBottom: "8px",
    fontSize: "14px",
    fontWeight: "700",
    color: "#334155",
  };

  const paymentInputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    border: "1px solid #cbd5e1",
    borderRadius: "10px",
    background: "#f8fafc",
    color: "#0f172a",
    fontSize: "14px",
    outline: "none",
  };

  const getPOItemSupplierKey = (item) => String(
    item?.supplierId?._id || item?.supplierId ||
    activePO?.supplierId?._id || activePO?.supplierId || "unassigned"
  );

  const openBillGenerator = () => {
    if (!activePO) return;
    const billedIds = new Set((activePO.generatedBills || []).flatMap((bill) => (bill.items || []).map((item) => String(item.stockItemId?._id || item.stockItemId))));
    const remainingItems = (activePO.items || []).filter((item) => !billedIds.has(String(item.stockItemId?._id || item.stockItemId)));
    const remainingSupplierKeys = [...new Set(remainingItems.map(getPOItemSupplierKey))];
    // Preselect all remaining items only when they belong to one vendor.
    // For multi-vendor POs, let the user select one vendor's items for each bill.
    setSelectedBillItemIds(remainingSupplierKeys.length === 1
      ? remainingItems.map((item) => String(item.stockItemId?._id || item.stockItemId))
      : []);
    setBillNumberDraft("");
    setShowBillGenerator(true);
  };

  const generateSelectedBill = async () => {
    if (!activePO || !billNumberDraft.trim() || !selectedBillItemIds.length) return showToast("Enter a bill number and select at least one stock item.", "error");
    const selectedSupplierKeys = new Set((activePO.items || [])
      .filter((item) => selectedBillItemIds.includes(String(item.stockItemId?._id || item.stockItemId)))
      .map(getPOItemSupplierKey));
    if (selectedSupplierKeys.size > 1) {
      return showToast("Generate one vendor bill at a time. Select stock items from only one supplier.", "error");
    }
    try {
      setSavingBill(true);
      await api.post(`/procurement/purchase-orders/${activePO._id}/generate-bill`, { billNumber: billNumberDraft.trim(), stockItemIds: selectedBillItemIds });
      showToast("Bill generated successfully.", "success");
      setShowBillGenerator(false);
      await load();
    } catch (error) { showToast(error.response?.data?.message || "Failed to generate bill.", "error"); }
    finally { setSavingBill(false); }
  };

  return (
    <div style={{ width: '100%', height: '100%', minHeight: 0, overflow: 'hidden', boxSizing: 'border-box', background: '#f1f5f9', display: 'flex', flexDirection: 'column', fontFamily: "'Inter', sans-serif" }}>
      
      {/* Header */}
      <div style={{ flex: '0 0 auto', padding: '10px 24px', background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
            Purchase <span style={{ color: '#6366f1' }}>Orders</span>
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '2px', borderRadius: '10px', gap: '1px' }}>
            <button
              onClick={() => setView("history")}
              style={{ padding: '5px 11px', borderRadius: '8px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer', background: view === 'history' ? '#fff' : 'transparent', color: view === 'history' ? '#6366f1' : '#64748b', boxShadow: view === 'history' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><History size={14}/> History</div>
            </button>
            <button
              onClick={() => setView("create")}
              style={{ padding: '5px 11px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer', background: view === 'create' ? '#fff' : 'transparent', color: view === 'create' ? '#6366f1' : '#64748b', boxShadow: view === 'create' ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><PackageCheck size={14}/> Intake</div>
            </button>
            <button
              onClick={() => setView("suppliers")}
              style={{
                padding: "5px 11px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
                background: view === "suppliers" ? "#fff" : "transparent",
                color: view === "suppliers" ? "#6366f1" : "#64748b",
                boxShadow: view === "suppliers" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Truck size={14} /> Suppliers
              </div>
            </button>
            <button
              onClick={() => {
                setView("ledgers");
                setSelectedBulkPOs({});
              }}
              style={{
                padding: "5px 11px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
                background: view === "ledgers" ? "#fff" : "transparent",
                color: view === "ledgers" ? "#6366f1" : "#64748b",
                boxShadow: view === "ledgers" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <BookOpen size={14} /> Ledgers
              </div>
            </button>
            <button
              onClick={() => setView("bills")}
              style={{
                padding: "5px 11px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
                background: view === "bills" ? "#fff" : "transparent",
                color: view === "bills" ? "#6366f1" : "#64748b",
                boxShadow: view === "bills" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <FileText size={14} /> Bills
              </div>
            </button>
            <button
              onClick={() => setView("payments")}
              style={{ padding: "5px 11px", borderRadius: "8px", border: "none", fontSize: "12px", fontWeight: "700", cursor: "pointer", background: view === "payments" ? "#fff" : "transparent", color: view === "payments" ? "#6366f1" : "#64748b", boxShadow: view === "payments" ? "0 4px 6px -1px rgba(0,0,0,0.1)" : "none" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}><CheckCircle2 size={14} /> Payments</div>
            </button>
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder={
              view === "history"
                ? "Search POs..."
                : view === "suppliers"
                ? "Search suppliers..."
                : view === "ledgers"
                ? "Search invoice, supplier, item..."
                : view === "bills" || view === "payments"
                ? "Search bill, vendor, item..."
                : "Search..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px 10px 36px', fontSize: '13px', width: '240px', outline: 'none' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flex: '1 1 auto', minHeight: 0, minWidth: 0, overflowY: 'auto', overflowX: 'hidden', scrollbarGutter: 'stable', padding: view === "history" ? '8px' : '14px', gap: view === "history" ? '8px' : '14px', boxSizing: 'border-box' }}>
        
        {view === "history" ? (
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', flex: '0 0 auto', minWidth: 0, gap: '5px' }}>
            <div style={{ width: '100%', minWidth: 0, flex: '0 0 auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', minWidth: 0, flexWrap: 'nowrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 5px', border: '1px solid #e2e8f0', borderRadius: '9px', background: '#fff', flex: '0 0 39%', minWidth: 0 }}>
                  <div style={{ fontSize: '10px', fontWeight: '900', color: '#64748b', whiteSpace: 'nowrap' }}>PO LIST</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '5px', flex: 1, minWidth: 0 }}>
                {[
                  { id: 'all', label: 'All', count: purchaseOrders.length },
                  { id: 'not-generated', label: 'No Bill', count: purchaseOrders.filter((po) => getPOBillingStatus(po) === 'not-generated').length },
                  { id: 'partial', label: 'Partial', count: purchaseOrders.filter((po) => getPOBillingStatus(po) === 'partial').length },
                  { id: 'generated', label: 'Billed', count: purchaseOrders.filter((po) => getPOBillingStatus(po) === 'generated').length },
                ].map((tab) => (
                  <button key={tab.id} type="button" onClick={() => setHistoryStatusFilter(tab.id)} style={{ padding: '5px 5px', borderRadius: '7px', border: historyStatusFilter === tab.id ? '1px solid #6366f1' : '1px solid #e2e8f0', background: historyStatusFilter === tab.id ? '#eef2ff' : '#fff', color: historyStatusFilter === tab.id ? '#4338ca' : '#475569', fontSize: '10px', fontWeight: '800', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', minWidth: 0 }}>
                    <span>{tab.label}</span><span>{tab.count}</span>
                  </button>
                ))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 5px', border: '1px solid #e2e8f0', borderRadius: '9px', background: '#fff', flex: '1 1 61%', minWidth: 0 }}>
                <div style={{ fontSize: '10px', fontWeight: '900', color: '#64748b', whiteSpace: 'nowrap' }}>ORDER DATE</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '4px', flex: 1 }}>
                  {[{id:'all',label:'All'},{id:'day',label:'Day'},{id:'week',label:'Week'},{id:'month',label:'Month'},{id:'custom',label:'Custom'}].map((option) => (
                    <button key={option.id} type="button" onClick={() => setHistoryDateFilter(option.id)} style={{ padding: '4px 3px', borderRadius: '6px', border: historyDateFilter === option.id ? '1px solid #6366f1' : '1px solid #e2e8f0', background: historyDateFilter === option.id ? '#eef2ff' : '#f8fafc', color: historyDateFilter === option.id ? '#4338ca' : '#64748b', fontSize: '10px', fontWeight: '800', cursor: 'pointer' }}>{option.label}</button>
                  ))}
                </div>
                {historyDateFilter === 'custom' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <label style={{ fontSize: '9px', color: '#64748b', fontWeight: '800' }}>FROM<input type="date" value={historyCustomFrom} onChange={(e) => setHistoryCustomFrom(e.target.value)} style={{ width: '100%', marginTop: '3px', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '10px' }} /></label>
                    <label style={{ fontSize: '9px', color: '#64748b', fontWeight: '800' }}>TO<input type="date" value={historyCustomTo} min={historyCustomFrom || undefined} onChange={(e) => setHistoryCustomTo(e.target.value)} style={{ width: '100%', marginTop: '3px', padding: '6px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '10px' }} /></label>
                  </div>
                )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flex: '1 1 auto', minHeight: 0, minWidth: 0, gap: '12px', overflow: 'hidden' }}>
              <div style={{ width: '300px', flex: '0 0 300px', minHeight: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <div style={{ fontSize: '10px', fontWeight: '900', color: '#64748b', paddingLeft: '4px' }}>SELECT ORDER ({filteredPOs.length})</div>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>Choose a PO to view its details</div>
              </div>
              <div style={{ flex: '1 1 auto', minHeight: 0, maxHeight: 'none', overflowX: 'hidden', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '8px', padding: '2px 4px 7px' }}>
                {filteredPOs.map(po => (
                  <div
                    key={po._id}
                    onClick={() =>
                      setSelectedPoId((prev) => (prev === po._id ? null : po._id))
                    }
                    style={{
                      padding: '9px 12px', borderRadius: '11px', cursor: 'pointer', flex: '0 0 auto', width: '100%', minWidth: 0,
                      background: selectedPoId === po._id ? '#fff' : getPOBillingStatus(po) === 'not-generated' ? '#fef2f2' : getPOBillingStatus(po) === 'generated' ? '#f0fdf4' : '#faf5ff',
                      border: `1px solid ${getPOBillingStatus(po) === 'not-generated' ? '#ef4444' : getPOBillingStatus(po) === 'generated' ? '#16a34a' : '#9333ea'}`,
                      boxShadow: selectedPoId === po._id ? '0 10px 15px -3px rgba(99, 102, 241, 0.1)' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: '700', color: selectedPoId === po._id ? '#6366f1' : '#1e293b' }}>
                        {po.poNumber || po.invoiceNumber || `PO-${po._id.slice(-4).toUpperCase()}`}
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: '600', color: '#94a3b8' }}>
                        {new Date(po.receivedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      ₹{po.totalAmount?.toLocaleString()} • {po.items?.length || 0} Items
                    </div>
                    {(() => { const status = getPOBillingStatus(po); const total = new Set((po.items || []).map((item) => String(item.stockItemId?._id || item.stockItemId || '')).filter(Boolean)).size; const billed = new Set((po.generatedBills || []).flatMap((bill) => (bill.items || []).map((item) => String(item.stockItemId?._id || item.stockItemId || ''))).filter(Boolean)); const billedCount = [...billed].filter((id) => (po.items || []).some((item) => String(item.stockItemId?._id || item.stockItemId || '') === id)).length; return <div style={{ marginTop: 7, fontSize: 10, fontWeight: 900, color: status === 'not-generated' ? '#b91c1c' : status === 'generated' ? '#15803d' : '#7e22ce' }}>{status === 'not-generated' ? 'NO BILL GENERATED' : status === 'generated' ? 'ALL ITEMS BILLED' : `PARTIALLY BILLED • ${billedCount}/${total} ITEMS`}</div>; })()}

                    {/* PURCHASE ORDER PAYMENT SUMMARY */}
                    {selectedPoId === po._id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          marginTop: "12px",
                          padding: "12px",
                          background: "#f8fafc",
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
                          PAYMENT SUMMARY
                        </div>

                        <div style={{ fontSize: "12px", marginTop: "6px" }}>
                          Total: <strong>₹{Number(po.totalAmount || 0).toLocaleString("en-IN")}</strong>
                        </div>

                        <div style={{ fontSize: "12px", color: "#059669", marginTop: "3px" }}>
                          Paid: <strong>₹{Number(po.paidAmount || 0).toLocaleString("en-IN")}</strong>
                        </div>

                        <div style={{ fontSize: "12px", color: "#dc2626", marginTop: "3px" }}>
                          Balance: <strong>₹{Number(po.balanceAmount || 0).toLocaleString("en-IN")}</strong>
                        </div>

                        {(po.supplierPaymentSummary || []).map((summary) => (
                          <div
                            key={summary.supplierId}
                            style={{
                              marginTop: "10px",
                              paddingTop: "10px",
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            <div style={{ fontSize: "11px", fontWeight: "800", color: "#334155" }}>
                              {summary.supplierName}
                            </div>

                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                              PO: ₹{Number(summary.poAmount || 0).toLocaleString("en-IN")}
                              {" • "}
                              Paid: ₹{Number(summary.paidAmount || 0).toLocaleString("en-IN")}
                            </div>

                            <div style={{ fontSize: "11px", color: "#dc2626", marginTop: "3px" }}>
                              Balance: ₹{Number(summary.balanceAmount || 0).toLocaleString("en-IN")}
                            </div>

                            <button
                              type="button"
                              disabled={Number(summary.balanceAmount || 0) <= 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                openPoPaymentForm(summary, po._id);
                              }}
                              style={{
                                marginTop: "7px",
                                padding: "7px 12px",
                                border: "none",
                                borderRadius: "7px",
                                background:
                                  Number(summary.balanceAmount || 0) > 0
                                    ? "#059669"
                                    : "#cbd5e1",
                                color: "#fff",
                                fontSize: "10px",
                                fontWeight: "800",
                                cursor:
                                  Number(summary.balanceAmount || 0) > 0
                                    ? "pointer"
                                    : "not-allowed",
                              }}
                            >
                              {Number(summary.balanceAmount || 0) > 0
                                ? "Record Payment"
                                : "Fully Paid"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              </div>

            <div style={{ flex: '1 1 auto', minHeight: 0, minWidth: 0, background: '#fff', borderRadius: '18px', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              {activePO ? (
                <>
                  {/* PO DETAILS SUMMARY */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      padding: "10px 12px",
                      borderBottom: "1px solid #e2e8f0",
                      flexShrink: 0,
                      background: "#fff",
                      overflow: "hidden",
                    }}
                  >
                    {/* TOP ROW: PO NUMBER, DATE, SUPPLIER, TOTALS */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                        width: "100%",
                      }}
                    >
                      {/* PO NUMBER */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "0 1 145px", minWidth: "115px" }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: "#6366f1" }}>PO NUMBER</span>
                        {isEditingPO ? (
                          <input
                            type="text"
                            value={editPoNumber}
                            onChange={(e) => setEditPoNumber(e.target.value)}
                            placeholder="Enter PO number"
                            style={{
                              width: "100%",
                              maxWidth: "150px",
                              padding: "6px 8px",
                              borderRadius: "7px",
                              border: "2px solid #6366f1",
                              fontSize: "12px",
                              fontWeight: 800,
                              color: "#0f172a",
                              outline: "none",
                            }}
                          />
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                              {activePO.poNumber || activePO.invoiceNumber || activePO.indentId?.indentNo || "N/A"}
                            </strong>
                            <button
                              type="button"
                              onClick={startEditingPO}
                              title="Edit PO number and prices"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "5px 7px",
                                borderRadius: "6px",
                                border: "1px solid #c7d2fe",
                                background: "#eef2ff",
                                color: "#4338ca",
                                cursor: "pointer",
                                flexShrink: 0,
                              }}
                            >
                              <Pencil size={12} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div style={{ width: "1px", height: "34px", background: "#e2e8f0", flex: "0 0 auto" }} />

                      {/* DATE */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "5px", flex: "0 1 105px", minWidth: "90px" }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: "#64748b" }}>DATE</span>
                        <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                          {new Date(activePO.receivedAt || activePO.createdAt).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </strong>
                      </div>

                      <div style={{ width: "1px", height: "34px", background: "#e2e8f0", flex: "0 0 auto" }} />

                      {/* SUPPLIER */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "5px", flex: "1 1 135px", width: "11%", minWidth: 0, maxWidth: "220px" }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: "#64748b" }}>SUPPLIER</span>
                        <strong style={{ fontSize: "12px", color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {activePO.supplierId?.name || "Product-wise suppliers"}
                        </strong>
                      </div>

                      {/* TOTAL VALUATION */}
                      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "4px", padding: "8px 11px", background: "#eef2ff", borderRadius: "8px", flex: "1 1 145px", minWidth: "130px" }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: "#64748b" }}>TOTAL VALUATION</span>
                        <strong style={{ fontSize: "14px", color: "#3730a3" }}>
                          ₹{Number(activePO.totalAmount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </strong>
                      </div>

                      {/* TOTAL RECEIVED */}
                      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "3px", padding: "8px 11px", background: isTotalReceivedMatching ? "#dcfce7" : "#fee2e2", borderRadius: "8px", flex: "1 1 145px", minWidth: "130px" }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: isTotalReceivedMatching ? "#15803d" : "#dc2626" }}>TOTAL RECEIVED</span>
                        <strong style={{ fontSize: "14px", color: isTotalReceivedMatching ? "#15803d" : "#dc2626" }}>
                          ₹{totalReceivedAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </strong>
                        <span style={{ fontSize: "9px", color: isTotalReceivedMatching ? "#15803d" : "#dc2626" }}>
                          {isTotalReceivedMatching ? "Received successfully" : "Receipt pending"}
                        </span>
                      </div>
                    </div>

                    {/* GODOWN-WISE VALUATION: ALL GODOWNS IN ONE HORIZONTAL ROW */}
                    {historyGodownValuations.length > 0 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", width: "100%", minWidth: 0 }}>
                        <span style={{ fontSize: "9px", fontWeight: 900, color: "#64748b", letterSpacing: "0.3px" }}>
                          GODOWN-WISE VALUATION
                        </span>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "row",
                            flexWrap: "nowrap",
                            alignItems: "stretch",
                            gap: "7px",
                            width: "100%",
                            minWidth: 0,
                            overflowX: "auto",
                            overflowY: "hidden",
                            paddingBottom: "2px",
                            boxSizing: "border-box",
                          }}
                        >
                          {historyGodownValuations.map((godown) => (
                            <div
                              key={godown.id}
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                                gap: "4px",
                                padding: "7px 8px",
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                borderRadius: "8px",
                                flex: "0 0 180px",
                                width: "180px",
                                minWidth: "180px",
                                maxWidth: "180px",
                                boxSizing: "border-box",
                              }}
                            >
                              <strong style={{ fontSize: "10px", fontWeight: 900, color: "#475569", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {godown.name}
                              </strong>
                              <span style={{ fontSize: "10px", fontWeight: 800, color: "#2563eb", whiteSpace: "nowrap" }}>
                                Intake: ₹{godown.intakeAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                              </span>
                              <span style={{ fontSize: "10px", fontWeight: 900, color: Math.abs(godown.receivedAmount - godown.intakeAmount) < 0.01 ? "#15803d" : "#dc2626", whiteSpace: "nowrap" }}>
                                Rec: ₹{godown.receivedAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* GENERATE BILL */}
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        onClick={openBillGenerator}
                        style={{
                          padding: "9px 12px",
                          border: "none",
                          borderRadius: "8px",
                          background: "#4f46e5",
                          color: "#fff",
                          fontSize: "11px",
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        Generate Bill ({(activePO.items || []).length - new Set((activePO.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))).size} remaining)
                      </button>
                    </div>
                  </div>
                  <div style={{ flex: '1 1 auto', minHeight: 0, minWidth: 0, padding: '8px 10px 10px', overflowY: 'auto', overflowX: 'hidden', boxSizing: 'border-box' }}>
                    <table style={{
                      width: '100%',
                      minWidth: 0,
                      tableLayout: 'fixed',
                      borderCollapse: 'separate',
                      borderSpacing: 0,
                      fontSize: '12px'
                    }}>
                      <thead>
                        <tr style={{ textAlign: "left", background: "#f8fafc", position: "sticky", top: 0, zIndex: 3 }}>
                          <th style={{ padding: "13px 14px", fontSize: "11px", color: "#64748b", width: "20%", minWidth: 0, position: "sticky", left: 0, zIndex: 4, background: "#f8fafc" }}>
                            PRODUCT
                          </th>

                          <th style={{ padding: "13px 14px", fontSize: "11px", color: "#64748b", width: "11%", minWidth: 0 }}>
                            GROUP
                          </th>

                          {historyGodowns.map((godown) => (
                            <th
                              key={godown.id}
                              style={{
                                padding: "13px 14px",
                                fontSize: "11px",
                                color: "#6366f1",
                                textAlign: "center",
                                width: `${Math.max(6, Math.min(18, 56 / Math.max(historyGodowns.length, 1)))}%`,
                                minWidth: 0,
                                whiteSpace: "normal"
                              }}
                            >
                              {godown.name}
                            </th>
                          ))}

                          <th style={{ padding: "13px 14px", fontSize: "11px", color: "#64748b", textAlign: "right", width: "13%", minWidth: 0 }}>
                            SUBTOTAL
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {(activePO.items || []).map((item, idx) => {
                          const sId = String(item.stockItemId?._id || item.stockItemId || idx);
                          const details = getStockDetails(item.stockItemId?._id || item.stockItemId);

                          const effectiveUnitPrice = isEditingPO
                            ? Number(editPoPrices[sId] ?? item.unitPrice ?? 0)
                            : Number(item.unitPrice || 0);

                          const totalApprovedQty = (item.godownQuantities || []).reduce(
                            (sum, entry) => sum + Number(entry.approvedQty || 0),
                            0
                          );

                          const rowSubtotal = totalApprovedQty * effectiveUnitPrice;

                          return (
                            <tr key={item._id || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "13px 14px", minWidth: "220px", position: "sticky", left: 0, zIndex: 1, background: "#fff" }}>
                                <div style={{ fontWeight: "800", color: "#1e293b" }}>
                                  {details.name}
                                </div>

                                {isEditingPO ? (
                                  <div style={{ display: "flex", alignItems: "center", gap: "4px", marginTop: "6px" }}>
                                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748b" }}>
                                      Rate: ₹
                                    </span>
                                    <input
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={editPoPrices[sId] ?? item.unitPrice}
                                      onChange={(e) =>
                                        setEditPoPrices((prev) => ({
                                          ...prev,
                                          [sId]: e.target.value === "" ? "" : Math.max(0, Number(e.target.value) || 0),
                                        }))
                                      }
                                      style={{
                                        width: "80px",
                                        padding: "5px 8px",
                                        borderRadius: "6px",
                                        border: "2px solid #6366f1",
                                        fontSize: "12px",
                                        fontWeight: "800",
                                        color: "#059669",
                                        outline: "none",
                                      }}
                                    />
                                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                                      / {details.unit}
                                    </span>
                                  </div>
                                ) : (
                                  <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                                    Rate: ₹{item.unitPrice} / {details.unit}
                                  </div>
                                )}
                              </td>

                              <td style={{ padding: "16px 12px" }}>
                                <span
                                  style={{
                                    background: "#eff6ff",
                                    color: "#3b82f6",
                                    padding: "4px 8px",
                                    borderRadius: "6px",
                                    fontSize: "10px",
                                    fontWeight: "700",
                                  }}
                                >
                                  {details.group}
                                </span>
                              </td>

                              {historyGodowns.map((godown) => {
                                const allocation = (item.godownQuantities || []).find(
                                  (entry) =>
                                    String(entry.godownId?._id || entry.godownId) === godown.id
                                );

                                const intakeQty = Number(allocation?.approvedQty || 0);
                                const receivedQty = Number(allocation?.receivedQty || 0);
                                const isMatching = Math.abs(receivedQty - intakeQty) < 0.000001;

                                return (
                                  <td
                                    key={godown.id}
                                    style={{
                                      padding: "12px",
                                      textAlign: "center",
                                      background: "#fafbff",
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "stretch",
                                        justifyContent: "center",
                                        gap: "5px",
                                        flexWrap: "nowrap",
                                        width: "100%",
                                        minWidth: 0,
                                      }}
                                    >
                                      <span
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          background: "#dbeafe",
                                          color: "#1d4ed8",
                                          padding: "6px 7px",
                                          fontSize: "10px",
                                          whiteSpace: "nowrap",
                                          borderRadius: "6px",
                                          fontWeight: "800",
                                          width: "100%",
                                          boxSizing: "border-box",
                                          minWidth: 0,
                                        }}
                                      >
                                        In: {intakeQty} {details.unit}
                                      </span>
                                      <span
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          background: isMatching ? "#dcfce7" : "#fee2e2",
                                          color: isMatching ? "#15803d" : "#dc2626",
                                          padding: "6px 7px",
                                          fontSize: "10px",
                                          whiteSpace: "nowrap",
                                          borderRadius: "6px",
                                          fontWeight: "800",
                                          width: "100%",
                                          boxSizing: "border-box",
                                          minWidth: 0,
                                        }}
                                      >
                                        Rec: {receivedQty} {details.unit}
                                      </span>
                                    </div>
                                  </td>
                                );
                              })}

                              <td
                                style={{
                                  padding: "16px 12px",
                                  textAlign: "right",
                                  fontWeight: "800",
                                  color: "#6366f1",
                                }}
                              >
                                ₹{rowSubtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ padding: '24px 40px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    {isEditingPO ? (
                      <>
                        <button
                          type="button"
                          onClick={cancelEditingPO}
                          disabled={savingPoEdit}
                          style={{
                            padding: '12px 20px',
                            background: '#fff',
                            color: '#475569',
                            border: '1px solid #cbd5e1',
                            borderRadius: '12px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            fontSize: '13px',
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={savePoChanges}
                          disabled={savingPoEdit}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '12px 24px',
                            background: '#6366f1',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '12px',
                            fontWeight: '800',
                            cursor: savingPoEdit ? 'not-allowed' : 'pointer',
                            fontSize: '13px',
                            boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.2)',
                          }}
                        >
                          <CheckCircle2 size={18} /> {savingPoEdit ? "Saving..." : "Save Changes"}
                        </button>
                      </>
                    ) : (
                      <button 
                        onClick={downloadExcel}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '13px', boxShadow: '0 10px 15px -3px rgba(16, 185, 129, 0.2)' }}
                      >
                        <Download size={18}/> Export Excel (.xlsx)
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>No records selected</div>
              )}
            </div>
            </div>
          </div>
        ) : view === "create" ? (
          /* Intake Creation Area */
          <div style={{ flex: 1, background: '#fff', borderRadius: '24px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div
              style={{
                padding: "24px 32px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              <div style={{ display: "flex", gap: "24px", alignItems: "flex-start", flexWrap: "wrap" }}>
                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      fontSize: "10px",
                      fontWeight: "900",
                      color: "#6366f1",
                      display: "block",
                      marginBottom: "8px",
                    }}
                  >
                    SELECT PENDING INDENT
                  </label>

                  <select
                    value={selectedIndentId}
                    onChange={(e) => setSelectedIndentId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "12px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      fontWeight: "700",
                      outline: "none",
                    }}
                  >
                    <option value="">Choose an indent to process...</option>
                    {pendingIntakeIndents.map((i) => (
                      <option key={i._id} value={i._id}>
                        {i.indentNo} — ₹{Number(i.totalAmount || 0).toLocaleString("en-IN")}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      fontSize: "10px",
                      fontWeight: "900",
                      color: "#dc2626",
                      display: "block",
                      marginBottom: "8px",
                    }}
                  >
                    SELECT SUPPLIER *
                  </label>

                  <select
                    value={selectedSupplierId}
                    onChange={(e) => handleDefaultSupplierChange(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "12px",
                      borderRadius: "12px",
                      border: selectedSupplierId
                        ? "1px solid #059669"
                        : "2px solid #dc2626",
                      background: "#f8fafc",
                      fontWeight: "700",
                      outline: "none",
                    }}
                  >
                    <option value="">
                      -- Select Supplier Before Entering Items --
                    </option>

                    {suppliers
                      .filter((supplier) => supplier.active !== false)
                      .map((supplier) => (
                        <option key={supplier._id} value={supplier._id}>
                          {supplier.name}
                        </option>
                      ))}
                  </select>

                  <div
                    style={{
                      fontSize: "11px",
                      color: selectedSupplierId ? "#059669" : "#dc2626",
                      fontWeight: "700",
                      marginTop: "6px",
                    }}
                  >
                    {selectedSupplierId
                      ? "Supplier selected. You can now enter quantities and prices."
                      : "Supplier selection is mandatory before entering quantities or prices."}
                  </div>
                </div>

                <div style={{ flex: 1 }}>
                  <label
                    style={{
                      fontSize: "10px",
                      fontWeight: "900",
                      color: "#6366f1",
                      display: "block",
                      marginBottom: "8px",
                    }}
                  >
                    PO NUMBER
                  </label>

                  <input
                    type="text"
                    placeholder="e.g., PO-2026/089"
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "12px",
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      fontWeight: "700",
                      outline: "none",
                    }}
                  />

                  <div
                    style={{
                      fontSize: "11px",
                      color: "#64748b",
                      fontWeight: "600",
                      marginTop: "6px",
                    }}
                  >
                    Replaces Indent ID in Purchase History
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <div
                    style={{
                      padding: "14px 20px",
                      background: "#eff6ff",
                      borderRadius: "14px",
                      minWidth: "140px",
                    }}
                  >
                    <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
                      TOTAL APPROVED QTY
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: "900", color: "#1d4ed8" }}>
                      {overallApprovedQty.toLocaleString("en-IN")}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: "14px 20px",
                      background: "#ecfdf5",
                      borderRadius: "14px",
                      minWidth: "170px",
                    }}
                  >
                    <div style={{ fontSize: "10px", fontWeight: "900", color: "#64748b" }}>
                      TOTAL PURCHASE AMOUNT
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: "900", color: "#059669" }}>
                      ₹{overallIntakeTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              {godownAmountTotals.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: "900",
                      color: "#64748b",
                      marginBottom: "5px",
                    }}
                  >
                    GODOWN-WISE PURCHASE ALLOCATION
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {godownAmountTotals.map((godown) => (
                      <div
                        key={godown.id}
                        style={{
                          padding: "10px 16px",
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          minWidth: "145px",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: "800", color: "#475569" }}>
                          {godown.name}
                        </div>
                        <div style={{ fontSize: "16px", fontWeight: "900", color: "#6366f1", marginTop: "4px" }}>
                          ₹{godown.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0 32px' }}>
              {editableItems.length > 0 ? (
                <table style={{ width: "100%", minWidth: "1000px", borderCollapse: "collapse" }}>
                  <thead style={{ position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
                    <tr style={{ textAlign: "left", borderBottom: "2px solid #e2e8f0" }}>
                      <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b" }}>
                        PRODUCT
                      </th>

                      {intakeGodowns.map((godown) => (
                        <th
                          key={godown.id}
                          style={{
                            padding: "18px 12px",
                            fontSize: "11px",
                            color: "#6366f1",
                            textAlign: "center",
                            minWidth: "145px",
                          }}
                        >
                          {godown.name}
                        </th>
                      ))}

                      <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "center" }}>
                        UNIT PRICE
                      </th>

                      <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "center" }}>
                        TOTAL QTY
                      </th>

                      <th style={{ padding: "18px 12px", fontSize: "11px", color: "#64748b", textAlign: "right" }}>
                        TOTAL AMOUNT
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {editableItems.map((item, idx) => (
                      <tr key={item.stockItemId || idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "18px 12px" }}>
                          <div style={{ fontWeight: "800", color: "#1e293b" }}>
                            {item.name}
                          </div>

                          <div style={{ marginTop: "5px", fontSize: "10px", color: "#64748b" }}>
                            {item.group} • Per {item.unit}
                          </div>

                          <div style={{ marginTop: "8px" }}>
                            <label
                              style={{
                                display: "block",
                                marginBottom: "5px",
                                fontSize: "10px",
                                fontWeight: "800",
                                color: "#475569",
                              }}
                            >
                              SUPPLIER FOR THIS PRODUCT
                            </label>
                            <select
                              value={item.supplierId || selectedSupplierId || item.defaultSupplierId || ""}
                              onChange={(e) => updateItemSupplier(idx, e.target.value)}
                              disabled={!selectedSupplierId}
                              style={{
                                width: "190px",
                                maxWidth: "100%",
                                padding: "8px",
                                borderRadius: "8px",
                                border: "1px solid #cbd5e1",
                                background: selectedSupplierId ? "#fff" : "#f1f5f9",
                                color: "#334155",
                                fontSize: "11px",
                                fontWeight: "700",
                                cursor: selectedSupplierId ? "pointer" : "not-allowed",
                              }}
                            >
                              <option value="">-- Select supplier --</option>
                              {suppliers
                                .filter((supplier) => supplier.active !== false)
                                .map((supplier) => (
                                  <option key={supplier._id} value={supplier._id}>
                                    {supplier.name}
                                  </option>
                                ))}
                            </select>
                            {item.supplierId && item.supplierId !== selectedSupplierId && (
                              <div style={{ marginTop: "4px", fontSize: "9px", color: "#059669", fontWeight: "800" }}>
                                Product-specific supplier
                              </div>
                            )}
                          </div>
                        </td>

                        {intakeGodowns.map((godown) => {
                          const entry = (item.godownQuantities || []).find(
                            (g) => String(g.godownId) === godown.id
                          );

                          const approvedQty = Number(entry?.approvedQty || 0);
                          const amount = approvedQty * Number(item.unitPrice || 0);

                          return (
                            <td
                              key={godown.id}
                              style={{
                                padding: "14px 10px",
                                textAlign: "center",
                                background: "#fafbff",
                              }}
                            >
                              {entry ? (
                                <>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={approvedQty}
                                    disabled={!selectedSupplierId}
                                    onChange={(e) =>
                                      updateGodownQty(idx, godown.id, e.target.value)
                                    }
                                    style={{
                                      width: "90px",
                                      padding: "9px",
                                      borderRadius: "8px",
                                      border: selectedSupplierId
                                        ? "2px solid #c7d2fe"
                                        : "2px solid #e2e8f0",
                                      textAlign: "center",
                                      fontWeight: "800",
                                      color: selectedSupplierId ? "#3730a3" : "#94a3b8",
                                      background: selectedSupplierId ? "#fff" : "#e2e8f0",
                                      outline: "none",
                                      cursor: selectedSupplierId ? "text" : "not-allowed",
                                    }}
                                  />

                                  <div style={{ fontSize: "10px", color: "#64748b", marginTop: "5px" }}>
                                    {item.unit}
                                  </div>

                                  <div
                                    style={{
                                      fontSize: "11px",
                                      color: "#059669",
                                      fontWeight: "800",
                                      marginTop: "5px",
                                    }}
                                  >
                                    ₹{amount.toLocaleString("en-IN", {
                                      maximumFractionDigits: 2,
                                    })}
                                  </div>
                                </>
                              ) : (
                                <span style={{ color: "#94a3b8" }}>—</span>
                              )}
                            </td>
                          );
                        })}

                        <td style={{ padding: "18px 12px", textAlign: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                            <span style={{ color: "#64748b", fontWeight: "700" }}>₹</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              disabled={!selectedSupplierId}
                              onChange={(e) => {
                                const newItems = [...editableItems];
                                newItems[idx] = {
                                  ...newItems[idx],
                                  unitPrice: Math.max(0, Number(e.target.value) || 0),
                                };
                                setEditableItems(newItems);
                              }}
                              style={{
                                width: "85px",
                                padding: "8px",
                                borderRadius: "8px",
                                border: "2px solid #e2e8f0",
                                textAlign: "center",
                                fontWeight: "800",
                                color: selectedSupplierId ? "#059669" : "#94a3b8",
                                background: selectedSupplierId ? "#fff" : "#e2e8f0",
                                cursor: selectedSupplierId ? "text" : "not-allowed",
                              }}
                            />
                          </div>
                        </td>

                        <td style={{ padding: "18px 12px", textAlign: "center", fontWeight: "800" }}>
                          {item.orderedQty.toLocaleString("en-IN")} {item.unit}
                        </td>

                        <td style={{ padding: "18px 12px", textAlign: "right", fontWeight: "900", color: "#6366f1" }}>
                          ₹{(item.orderedQty * item.unitPrice).toLocaleString("en-IN", {
                            maximumFractionDigits: 2,
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "14px" }}>
                  Please select a pending indent from the dropdown above
                </div>
              )}
            </div>

            {editableItems.length > 0 && (
              <div style={{ padding: '24px 32px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={createPO}
                  disabled={loading || !selectedSupplierId}
                  style={{
                    background: selectedSupplierId ? "#6366f1" : "#94a3b8",
                    color: "#fff",
                    border: "none",
                    padding: "14px 32px",
                    borderRadius: "14px",
                    fontWeight: "800",
                    cursor: loading || !selectedSupplierId ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    opacity: !selectedSupplierId ? 0.65 : 1,
                    boxShadow: selectedSupplierId
                      ? "0 10px 15px -3px rgba(99, 102, 241, 0.3)"
                      : "none",
                  }}
                >
                  <CheckCircle2 size={18}/> {loading ? "Creating Purchase Order..." : "Create Purchase Order"}
                </button>
              </div>
            )}
          </div>
        ) : view === "suppliers" ? (
          /* SUPPLIERS MANAGEMENT TAB */
          <div
            style={{
              flex: 1,
              background: "#fff",
              borderRadius: "24px",
              border: "1px solid #e2e8f0",
              padding: "24px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "#0f172a" }}>
                  Supplier Management
                </h2>
                <p style={{
                  color: "#64748b",
                  fontSize: "12px",
                  margin: "4px 0 0",
                }}>
                  Manage your registered suppliers
                </p>
              </div>

              <button
                onClick={openAddSupplier}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "12px 18px",
                  border: "none",
                  borderRadius: "10px",
                  background: "#6366f1",
                  color: "#fff",
                  fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                <Plus size={16} />
                Add Supplier
              </button>
            </div>

            <div style={{
              display: "flex",
              gap: "16px",
              marginBottom: "16px",
            }}>
              <div style={{
                background: "#eff6ff",
                padding: "16px",
                borderRadius: "12px",
                flex: 1,
              }}>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  TOTAL SUPPLIERS
                </div>
                <div style={{ fontSize: "24px", fontWeight: "900" }}>
                  {suppliers.length}
                </div>
              </div>

              <div style={{
                background: "#ecfdf5",
                padding: "16px",
                borderRadius: "12px",
                flex: 1,
              }}>
                <div style={{ fontSize: "11px", color: "#64748b" }}>
                  ACTIVE SUPPLIERS
                </div>
                <div style={{ fontSize: "24px", fontWeight: "900" }}>
                  {suppliers.filter((s) => s.active !== false).length}
                </div>
              </div>
            </div>

            {filteredSuppliers.length > 0 ? (
              <table style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}>
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    {[
                      "SUPPLIER",
                      "CONTACT PERSON",
                      "MOBILE",
                      "EMAIL",
                      "GST NUMBER",
                      "STATUS",
                      "ACTION",
                    ].map((heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: "14px 12px",
                          fontSize: "10px",
                          color: "#64748b",
                        }}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredSuppliers.map((supplier) => (
                    <tr
                      key={supplier._id}
                      style={{ borderBottom: "1px solid #f1f5f9" }}
                    >
                      <td style={{ padding: "14px 12px", fontWeight: "800" }}>
                        {supplier.name}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {supplier.contactPerson || "-"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {supplier.mobile || "-"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {supplier.email || "-"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {supplier.gstNumber || "-"}
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        <span style={{
                          color: supplier.active !== false ? "#15803d" : "#dc2626",
                          fontWeight: "800",
                        }}>
                          {supplier.active !== false ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td style={{ padding: "14px 12px" }}>
                        {/* SUPPLIER-LEVEL PAYMENT BUTTON */}
                        <button
                          type="button"
                          onClick={() => openSupplierPaymentForm(supplier)}
                          title="Record payment for this supplier"
                          style={{
                            marginRight: "8px",
                            border: "1px solid #bbf7d0",
                            background: "#f0fdf4",
                            color: "#15803d",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontWeight: "700",
                          }}
                        >
                          Record Payment
                        </button>

                        {/* VIEW LEDGER BUTTON -> Switches to Ledgers Tab */}
                        <button
                          type="button"
                          onClick={() => openSupplierLedger(supplier)}
                          title="View Supplier Ledger"
                          style={{
                            marginRight: "8px",
                            border: "1px solid #c7d2fe",
                            background: "#eef2ff",
                            color: "#4338ca",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontWeight: "700",
                          }}
                        >
                          View Ledger
                        </button>

                        {/* EDIT BUTTON */}
                        <button
                          type="button"
                          onClick={() => openEditSupplier(supplier)}
                          title="Edit Supplier"
                          style={{
                            border: "1px solid #e2e8f0",
                            background: "#fff",
                            color: "#475569",
                            padding: "8px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Pencil size={15} color="#475569" />
                        </button>

                        {/* ACTIVATE / DEACTIVATE */}
                        <button
                          onClick={() => toggleSupplierStatus(supplier)}
                          style={{
                            marginLeft: "8px",
                            border: "1px solid #e2e8f0",
                            background: "#fff",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            color: supplier.active !== false ? "#dc2626" : "#15803d",
                            fontSize: "11px",
                            fontWeight: "700",
                          }}
                        >
                          {supplier.active !== false ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{
                textAlign: "center",
                padding: "60px",
                color: "#94a3b8",
              }}>
                <Users size={35} />
                <p>No suppliers found.</p>
              </div>
            )}
          </div>
        ) : view === "ledgers" ? (
          /* LEDGERS TAB: SHOWS EACH SUPPLIER INDIVIDUALLY PER PURCHASE ORDER WITH THEIR ITEMS & AMOUNTS */
          <div
            style={{
              flex: 1,
              background: "#fff",
              borderRadius: "24px",
              border: "1px solid #e2e8f0",
              padding: "24px",
              overflowY: "auto",
            }}
          >
            {/* TOP BAR: SUPPLIER FILTER + DATE FILTERS */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: "16px",
                flexWrap: "wrap",
                paddingBottom: "20px",
                borderBottom: "1px solid #f1f5f9",
                marginBottom: "20px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "#0f172a" }}>
                  {selectedLedgerSupplier
                    ? `Supplier Ledger — ${selectedLedgerSupplier.name}`
                    : "Purchase Order Ledgers"}
                </h2>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                  Supplier-wise purchase orders with invoice, individual supplier amounts, and purchased items
                </p>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                {/* OPTIONAL SUPPLIER FILTER */}
                <select
                  value={selectedLedgerSupplier?._id || ""}
                  onChange={(e) => {
                    const supplier = suppliers.find((s) => s._id === e.target.value);
                    openSupplierLedger(supplier || null);
                  }}
                  style={{
                    padding: "10px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "9px",
                    background: "#f8fafc",
                    color: "#0f172a",
                    fontSize: "12px",
                    fontWeight: "800",
                    outline: "none",
                    cursor: "pointer",
                    minWidth: "200px",
                  }}
                >
                  <option value="">All Suppliers</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.name} {supplier.active === false ? "(Inactive)" : ""}
                    </option>
                  ))}
                </select>

                {/* DATE FILTER */}
                <select
                  value={ledgerDateFilter}
                  onChange={(e) => {
                    setLedgerDateFilter(e.target.value);
                    setSelectedBulkPOs({});
                  }}
                  style={{
                    padding: "10px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "9px",
                    background: "#f8fafc",
                    color: "#0f172a",
                    fontSize: "12px",
                    fontWeight: "700",
                    outline: "none",
                    cursor: "pointer",
                  }}
                >
                  <option value="all">All Dates</option>
                  <option value="day">Today (Day Wise)</option>
                  <option value="week">This Week (Week Wise)</option>
                  <option value="month">This Month (Month Wise)</option>
                  <option value="custom">Custom Date Range</option>
                </select>

                {ledgerDateFilter === "custom" && (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <input
                      type="date"
                      value={ledgerCustomFrom}
                      onChange={(e) => {
                        setLedgerCustomFrom(e.target.value);
                        setSelectedBulkPOs({});
                      }}
                      style={{
                        padding: "8px 10px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        fontSize: "12px",
                        background: "#fff",
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "700" }}>
                      to
                    </span>
                    <input
                      type="date"
                      value={ledgerCustomTo}
                      onChange={(e) => {
                        setLedgerCustomTo(e.target.value);
                        setSelectedBulkPOs({});
                      }}
                      style={{
                        padding: "8px 10px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        fontSize: "12px",
                        background: "#fff",
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* SUMMARY CARDS */}
            {(() => {
              const totals = allLedgerPOs.reduce(
                (acc, po) => {
                  acc.purchases += po.totalAmount;
                  acc.paid += po.paidAmount;
                  acc.pending += po.balanceAmount;
                  return acc;
                },
                { purchases: 0, paid: 0, pending: 0 }
              );

              return (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "12px",
                    marginBottom: "20px",
                    alignItems: "stretch",
                  }}
                >
                  {[
                    ["TOTAL PURCHASES AMOUNT", totals.purchases, "#2563eb"],
                    ["TOTAL AMOUNT PAID", totals.paid, "#059669"],
                    ["PENDING BALANCE TO PAY", totals.pending, "#dc2626"],
                  ].map(([label, amount, valueColor]) => (
                    <div
                      key={label}
                      style={{
                        minWidth: 0,
                        height: "78px",
                        boxSizing: "border-box",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        padding: "12px 15px",
                        borderRadius: "10px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "10px",
                          color: "#64748b",
                          fontWeight: "800",
                        }}
                      >
                        {label}
                      </div>

                      <div
                        style={{
                          fontSize: "19px",
                          fontWeight: "900",
                          marginTop: "6px",
                          color: valueColor,
                        }}
                      >
                        ₹{Number(amount).toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* SUPPLIER-WISE PURCHASE ORDERS LIST */}
            {(() => {
              const money = (value) =>
                `₹${Number(value || 0).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`;

              const selectableUnpaidPOs = allLedgerPOs.filter(
                (po) => po.balanceAmount > 0.001 && po.supplierId
              );

              const allFilteredSelected =
                selectableUnpaidPOs.length > 0 &&
                selectableUnpaidPOs.every((po) => Boolean(selectedBulkPOs[po.poKey]));

              const toggleSelectAllFilteredPOs = () => {
                if (allFilteredSelected) {
                  setSelectedBulkPOs({});
                } else {
                  const next = {};
                  selectableUnpaidPOs.forEach((po) => {
                    next[po.poKey] = po;
                  });
                  setSelectedBulkPOs(next);
                }
              };

              const selected = Object.values(selectedBulkPOs);
              const selectedSupplierIds = new Set(
                selected.map((po) => po.supplierId).filter(Boolean)
              );
              const canMakeBulkPayment =
                selected.length > 0 && selectedSupplierIds.size === 1;

              const selectedPurchaseTotal = selected.reduce(
                (sum, po) => sum + Number(po.totalAmount || 0),
                0
              );
              const selectedOutstandingTotal = selected.reduce(
                (sum, po) => sum + Number(po.balanceAmount || 0),
                0
              );

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {/* HEADER + BULK ACTION BAR */}
                  <div
                    style={{
                      padding: "15px 18px",
                      background: "#eef2ff",
                      borderRadius: "12px",
                      border: "1px solid #c7d2fe",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: "900",
                            color: "#4338ca",
                          }}
                        >
                          SUPPLIER PURCHASE LEDGER ENTRIES ({allLedgerPOs.length})
                        </div>
                        <div
                          style={{
                            fontSize: "11px",
                            color: "#64748b",
                            marginTop: "4px",
                          }}
                        >
                          Each supplier is listed individually with his own products, PO amount, paid amount, and balance
                        </div>
                      </div>

                      {selectedLedgerSupplier && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                          }}
                        >
                          <button
                            type="button"
                            onClick={toggleSelectAllFilteredPOs}
                            disabled={!selectableUnpaidPOs.length}
                            style={{
                              padding: "9px 14px",
                              border: "1px solid #c7d2fe",
                              borderRadius: "8px",
                              background: allFilteredSelected ? "#4338ca" : "#fff",
                              color: allFilteredSelected ? "#fff" : "#4338ca",
                              fontSize: "11px",
                              fontWeight: "800",
                              cursor: selectableUnpaidPOs.length ? "pointer" : "not-allowed",
                              opacity: selectableUnpaidPOs.length ? 1 : 0.5,
                            }}
                          >
                            {allFilteredSelected
                              ? "Deselect All"
                              : `Select All Unpaid (${selectableUnpaidPOs.length})`}
                          </button>

                          <button
                            type="button"
                            onClick={openBulkPayment}
                            disabled={!canMakeBulkPayment}
                            style={{
                              padding: "9px 16px",
                              border: "none",
                              borderRadius: "8px",
                              background: canMakeBulkPayment ? "#059669" : "#cbd5e1",
                              color: "#fff",
                              fontSize: "11px",
                              fontWeight: "900",
                              cursor: canMakeBulkPayment ? "pointer" : "not-allowed",
                            }}
                          >
                            + Make Payment ({selected.length})
                          </button>
                        </div>
                      )}
                    </div>

                    {selected.length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: "12px",
                          marginTop: "14px",
                          flexWrap: "wrap",
                        }}
                      >
                        <div
                          style={{
                            flex: 1,
                            minWidth: "160px",
                            padding: "10px",
                            background: "#fff",
                            borderRadius: "8px",
                          }}
                        >
                          <div style={{ fontSize: "9px", color: "#64748b" }}>
                            SELECTED PURCHASE AMOUNT
                          </div>
                          <strong style={{ color: "#2563eb", fontSize: "15px" }}>
                            {money(selectedPurchaseTotal)}
                          </strong>
                        </div>

                        <div
                          style={{
                            flex: 1,
                            minWidth: "160px",
                            padding: "10px",
                            background: "#fff",
                            borderRadius: "8px",
                          }}
                        >
                          <div style={{ fontSize: "9px", color: "#64748b" }}>
                            SELECTED OUTSTANDING
                          </div>
                          <strong style={{ color: "#dc2626", fontSize: "15px" }}>
                            {money(selectedOutstandingTotal)}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* INDIVIDUAL SUPPLIER PO CARDS */}
                  {allLedgerPOs.length > 0 ? (
                    allLedgerPOs.map((po) => {
                      const isExpanded = Boolean(
                        expandedLedgerPOs[`${po.poKey}-expanded`]
                      );
                      const isSelected = Boolean(selectedBulkPOs[po.poKey]);

                      const poPayments =
                        selectedLedgerSupplier && supplierLedger?.ledger
                          ? (supplierLedger.ledger || []).filter((payment) => {
                              const paymentPoId = String(
                                payment.purchaseOrderId?._id ||
                                  payment.purchaseOrderId ||
                                  ""
                              );
                              return (
                                payment.type === "payment" &&
                                paymentPoId === po.purchaseOrderId
                              );
                            })
                          : [];

                      return (
                        <div
                          key={po.poKey}
                          style={{
                            border: "1px solid #e2e8f0",
                            borderRadius: "16px",
                            overflow: "hidden",
                            background: "#fff",
                          }}
                        >
                          {/* PO HEADER ROW */}
                          <div
                            style={{
                              padding: "12px 16px",
                              background: isSelected ? "#f0fdf4" : "#f8fafc",
                              borderBottom: isExpanded ? "1px solid #e2e8f0" : "none",
                            }}
                          >
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: selectedLedgerSupplier
                                  ? "28px 1.2fr 1.4fr 1fr 1fr 1fr 100px"
                                  : "1.2fr 1.4fr 1fr 1fr 1fr 100px",
                                alignItems: "center",
                                gap: "12px",
                              }}
                            >
                              {selectedLedgerSupplier && (
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={po.balanceAmount <= 0.001}
                                  onChange={() => toggleBulkPOSelection(po)}
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    cursor:
                                      po.balanceAmount > 0.001
                                        ? "pointer"
                                        : "not-allowed",
                                  }}
                                />
                              )}

                              {/* INVOICE & DATE */}
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: "9px",
                                    fontWeight: "800",
                                    color: "#94a3b8",
                                  }}
                                >
                                  INVOICE
                                </div>
                                <div
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: "900",
                                    color: "#1e293b",
                                  }}
                                >
                                  {po.indentNo}
                                </div>
                                <div
                                  style={{
                                    fontSize: "10px",
                                    color: "#64748b",
                                    marginTop: "2px",
                                  }}
                                >
                                  {po.date
                                    ? new Date(po.date).toLocaleDateString("en-GB")
                                    : "-"}
                                </div>
                              </div>

                              {/* INDIVIDUAL SUPPLIER NAME */}
                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontSize: "9px",
                                    fontWeight: "800",
                                    color: "#94a3b8",
                                  }}
                                >
                                  SUPPLIER
                                </div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    fontWeight: "800",
                                    color: "#334155",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                  title={po.supplierName}
                                >
                                  {po.supplierName}
                                </div>
                                {po.isMultiSupplierPO && (
                                  <span
                                    style={{
                                      display: "inline-block",
                                      marginTop: "3px",
                                      padding: "2px 6px",
                                      borderRadius: "5px",
                                      background: "#eef2ff",
                                      color: "#4338ca",
                                      fontSize: "9px",
                                      fontWeight: "800",
                                    }}
                                  >
                                    Split PO
                                  </span>
                                )}
                              </div>

                              {/* SUPPLIER PO AMOUNT */}
                              <div>
                                <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
                                  PO AMOUNT
                                </div>
                                <strong style={{ fontSize: "12px", color: "#2563eb" }}>
                                  {money(po.totalAmount)}
                                </strong>
                              </div>

                              {/* SUPPLIER PAID AMOUNT */}
                              <div>
                                <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
                                  PAID
                                </div>
                                <strong style={{ fontSize: "12px", color: "#059669" }}>
                                  {money(po.paidAmount)}
                                </strong>
                              </div>

                              {/* SUPPLIER BALANCE AMOUNT */}
                              <div>
                                <div style={{ fontSize: "9px", color: "#94a3b8", fontWeight: "800" }}>
                                  BALANCE
                                </div>
                                <strong style={{ fontSize: "12px", color: "#dc2626" }}>
                                  {money(po.balanceAmount)}
                                </strong>
                              </div>

                              {/* EXPAND / COLLAPSE DROPDOWN BUTTON */}
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedLedgerPOs((prev) => ({
                                    ...prev,
                                    [`${po.poKey}-expanded`]: !prev[`${po.poKey}-expanded`],
                                  }))
                                }
                                style={{
                                  padding: "7px 10px",
                                  border: "1px solid #c7d2fe",
                                  borderRadius: "8px",
                                  background: isExpanded ? "#4338ca" : "#eef2ff",
                                  color: isExpanded ? "#fff" : "#4338ca",
                                  fontSize: "10px",
                                  fontWeight: "800",
                                  cursor: "pointer",
                                }}
                              >
                                {isExpanded ? "▲ Hide" : `▼ Items (${po.items.length})`}
                              </button>
                            </div>
                          </div>

                          {/* EXPANDABLE SUPPLIER ITEMS & PAYMENT ACTIONS */}
                          {isExpanded && (
                            <div
                              style={{
                                padding: "16px 20px",
                                background: "#f8fafc",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: "5px",
                                  flexWrap: "wrap",
                                  gap: "8px",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: "900",
                                    color: "#4338ca",
                                  }}
                                >
                                  {po.supplierName.toUpperCase()} — ITEMS ({po.items.length})
                                </div>

                                {po.supplierId && (
                                  <button
                                    type="button"
                                    disabled={po.balanceAmount <= 0.001}
                                    onClick={() =>
                                      openPoPaymentForm(
                                        {
                                          supplierId: po.supplierId,
                                          supplierName: po.supplierName,
                                          poAmount: po.totalAmount,
                                          paidAmount: po.paidAmount,
                                          balanceAmount: po.balanceAmount,
                                        },
                                        po.purchaseOrderId
                                      )
                                    }
                                    style={{
                                      padding: "6px 12px",
                                      border: "none",
                                      borderRadius: "7px",
                                      background:
                                        po.balanceAmount > 0.001
                                          ? "#059669"
                                          : "#cbd5e1",
                                      color: "#fff",
                                      fontSize: "10px",
                                      fontWeight: "800",
                                      cursor:
                                        po.balanceAmount > 0.001
                                          ? "pointer"
                                          : "not-allowed",
                                    }}
                                  >
                                    {po.balanceAmount > 0.001
                                      ? `Record Payment (${po.supplierName})`
                                      : "Fully Paid"}
                                  </button>
                                )}
                              </div>

                              {/* SUPPLIER'S PURCHASED ITEMS TABLE */}
                              <div
                                style={{
                                  overflowX: "auto",
                                  background: "#fff",
                                  border: "1px solid #e2e8f0",
                                  borderRadius: "10px",
                                }}
                              >
                                <table
                                  style={{
                                    width: "100%",
                                    borderCollapse: "collapse",
                                  }}
                                >
                                  <thead>
                                    <tr style={{ background: "#eef2ff" }}>
                                      {[
                                        "PRODUCT",
                                        "QUANTITY",
                                        "UNIT PRICE",
                                        "AMOUNT",
                                      ].map((heading) => (
                                        <th
                                          key={heading}
                                          style={{
                                            padding: "11px 12px",
                                            textAlign: "left",
                                            fontSize: "10px",
                                            color: "#475569",
                                          }}
                                        >
                                          {heading}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {po.items.map((item) => (
                                      <tr
                                        key={item.key}
                                        style={{
                                          borderTop: "1px solid #f1f5f9",
                                        }}
                                      >
                                        <td
                                          style={{
                                            padding: "11px 12px",
                                            fontSize: "12px",
                                            fontWeight: "800",
                                            color: "#1e293b",
                                          }}
                                        >
                                          {item.productName}
                                        </td>
                                        <td
                                          style={{
                                            padding: "11px 12px",
                                            fontSize: "12px",
                                          }}
                                        >
                                          {item.quantity.toLocaleString("en-IN")} {item.unit}
                                        </td>
                                        <td
                                          style={{
                                            padding: "11px 12px",
                                            fontSize: "12px",
                                          }}
                                        >
                                          {money(item.unitPrice)}
                                        </td>
                                        <td
                                          style={{
                                            padding: "11px 12px",
                                            fontSize: "12px",
                                            fontWeight: "900",
                                            color: "#2563eb",
                                          }}
                                        >
                                          {money(item.amount)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>

                              {/* PAYMENT TRANSACTIONS IF LOADED */}
                              {poPayments.length > 0 && (
                                <div style={{ marginTop: "14px" }}>
                                  <div
                                    style={{
                                      fontSize: "11px",
                                      fontWeight: "900",
                                      color: "#059669",
                                      marginBottom: "8px",
                                    }}
                                  >
                                    PAYMENT TRANSACTIONS ({poPayments.length})
                                  </div>
                                  <div
                                    style={{
                                      overflowX: "auto",
                                      background: "#fff",
                                      border: "1px solid #e2e8f0",
                                      borderRadius: "10px",
                                    }}
                                  >
                                    <table
                                      style={{
                                        width: "100%",
                                        borderCollapse: "collapse",
                                      }}
                                    >
                                      <thead>
                                        <tr style={{ background: "#ecfdf5" }}>
                                          {[
                                            "DATE",
                                            "METHOD",
                                            "REFERENCE",
                                            "NOTES",
                                            "AMOUNT PAID",
                                          ].map((heading) => (
                                            <th
                                              key={heading}
                                              style={{
                                                padding: "10px 12px",
                                                textAlign: "left",
                                                fontSize: "10px",
                                                color: "#475569",
                                              }}
                                            >
                                              {heading}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {poPayments
                                          .sort((a, b) => new Date(b.date) - new Date(a.date))
                                          .map((payment, pIdx) => (
                                            <tr
                                              key={payment._id || pIdx}
                                              style={{ borderTop: "1px solid #f1f5f9" }}
                                            >
                                              <td style={{ padding: "10px 12px", fontSize: "11px" }}>
                                                {payment.date
                                                  ? new Date(payment.date).toLocaleDateString("en-GB")
                                                  : "-"}
                                              </td>
                                              <td
                                                style={{
                                                  padding: "10px 12px",
                                                  fontSize: "11px",
                                                  fontWeight: "700",
                                                }}
                                              >
                                                {payment.method || "-"}
                                              </td>
                                              <td style={{ padding: "10px 12px", fontSize: "11px" }}>
                                                {payment.reference || "-"}
                                              </td>
                                              <td style={{ padding: "10px 12px", fontSize: "11px" }}>
                                                {payment.notes || "-"}
                                              </td>
                                              <td
                                                style={{
                                                  padding: "10px 12px",
                                                  fontSize: "12px",
                                                  fontWeight: "900",
                                                  color: "#059669",
                                                }}
                                              >
                                                {money(payment.credit)}
                                              </td>
                                            </tr>
                                          ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div
                      style={{
                        padding: "50px 20px",
                        textAlign: "center",
                        color: "#94a3b8",
                        border: "1px dashed #cbd5e1",
                        borderRadius: "12px",
                      }}
                    >
                      No Purchase Orders found.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (view === "bills" || view === "payments") ? (
          /* BILLS / PAYMENTS TAB: VENDOR-WISE REGISTER */
          <div
            style={{
              flex: 1,
              background: "#fff",
              borderRadius: "18px",
              border: "1px solid #e2e8f0",
              padding: "22px",
              overflow: "visible",
              minWidth: 0,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
              <div>
                <h2 style={{ margin: 0, color: "#0f172a", fontSize: "20px" }}>{view === "payments" ? "Vendor Payments Register" : "Unpaid Bills Register"}</h2>
                <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: "12px" }}>{view === "payments" ? "Bills with recorded payments, including partially and fully paid bills." : "Only bills with no recorded payment are shown here."}</p>
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: "10px", flexWrap: "wrap" }}>
                <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>
                  DATE FILTER
                  <select value={billDateFilter} onChange={(e) => setBillDateFilter(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px", background: "#fff" }}>
                    <option value="all">All</option><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option><option value="custom">Custom</option>
                  </select>
                </label>
                {billDateFilter === "custom" && <>
                  <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>FROM DATE<input type="date" value={billCustomFrom} max={billCustomTo || undefined} onChange={(e) => setBillCustomFrom(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px" }} /></label>
                  <label style={{ display: "grid", gap: "5px", color: "#64748b", fontSize: "10px", fontWeight: "800" }}>TO DATE<input type="date" value={billCustomTo} min={billCustomFrom || undefined} onChange={(e) => setBillCustomTo(e.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#334155", fontSize: "12px" }} /></label>
                </>}
                <button type="button" onClick={exportVendorBillsToExcel} disabled={!displayedBills.length} style={{ display: "inline-flex", alignItems: "center", gap: "7px", padding: "10px 13px", border: "none", borderRadius: "8px", background: displayedBills.length ? "#15803d" : "#94a3b8", color: "#fff", fontSize: "11px", fontWeight: "800", cursor: displayedBills.length ? "pointer" : "not-allowed" }}><Download size={14} /> Excel</button>
                <div style={{ textAlign: "right", minWidth: "130px" }}>
                  <div style={{ color: "#64748b", fontSize: "10px", fontWeight: "800" }}>GRAND TOTAL</div>
                  <div style={{ color: "#0f172a", fontSize: "22px", fontWeight: "900" }}>₹{billsGrandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            <div style={{ width: "100%", maxWidth: "100%", border: "1px solid #cbd5e1", borderRadius: "8px" }}>
              <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "10px", color: "#1e293b", textAlign: "center" }}>
                <colgroup>
                  {["11%", "7%", "7%", "7%", "10%", "5%", "6%", "6%", "5%", "6%", "8%", "5%", "7%", "6%"].map((width, index) => <col key={index} style={{ width }} />)}
                </colgroup>
                <thead>
                  <tr style={{ background: "#eef2f7", color: "#334155" }}>
                    {["VENDOR NAME", "BILL NO", "PO NO", "DATE", "ITEM", "QTY", "PRICE", "TOTAL", "CHANGE", "OLD PRICE", "PAYMENT STATUS", "PAID", "BALANCE DUE", "ACTION"].map((heading) => (
                      <th key={heading} style={{ padding: "8px 4px", border: "1px solid #cbd5e1", textAlign: "center", whiteSpace: "normal", overflowWrap: "anywhere", fontSize: "9px", lineHeight: 1.2 }}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayedBills.length ? displayedBills.map((vendor) => {
                    const rowCount = vendor.bills.reduce((sum, bill) => sum + Math.max(1, bill.items.length), 0);
                    let vendorCellShown = false;
                    return (
                      <React.Fragment key={vendor.supplierId || vendor.vendorName}>
                        {vendor.bills.map((bill) => bill.items.length ? bill.items.map((line, lineIndex) => (
                          <tr key={line.key} style={{ background: "#fff" }}>
                            {!vendorCellShown && (<td rowSpan={rowCount + 1} style={{ padding: "7px 4px", border: "1px solid #cbd5e1", fontWeight: "800", verticalAlign: "top", overflowWrap: "anywhere" }}>{vendor.vendorName}</td>)}
                            {(() => { if (!vendorCellShown) vendorCellShown = true; return null; })()}
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{lineIndex === 0 ? bill.invoiceNumber : ""}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", fontWeight: 800, color: "#4f46e5" }}>{lineIndex === 0 ? bill.poNumber : ""}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{lineIndex === 0 && bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : ""}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{line.productName}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", whiteSpace: "nowrap" }}>{line.quantity.toLocaleString("en-IN")} {line.unit}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", whiteSpace: "nowrap" }}>{line.unitPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", whiteSpace: "nowrap" }}>{line.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", fontWeight: "900", color: line.priceChange === "up" ? "#dc2626" : line.priceChange === "down" ? "#15803d" : line.priceChange === "same" ? "#ca8a04" : "#64748b" }}>{line.priceChange === "up" ? "▲ UP" : line.priceChange === "down" ? "▼ DOWN" : line.priceChange === "same" ? "● SAME" : "NEW"}</td>
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center" }}>{line.oldPrice === null ? "—" : <>{line.oldPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{line.oldVendorName ? <div style={{ fontSize: "8px", color: "#64748b" }}>{line.oldVendorName}</div> : null}</>}</td>
                            {lineIndex === 0 && <>
                              <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}><span style={{ display: "inline-block", padding: "4px 7px", borderRadius: "999px", fontSize: "10px", fontWeight: "900", color: bill.paymentStatus === "Paid" ? "#166534" : bill.paymentStatus === "Partially Paid" ? "#92400e" : "#b91c1c", background: bill.paymentStatus === "Paid" ? "#dcfce7" : bill.paymentStatus === "Partially Paid" ? "#fef3c7" : "#fee2e2" }}>{bill.paymentStatus.toUpperCase()}</span></td>
                              <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", whiteSpace: "nowrap" }}>₹{bill.paid.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                              <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", whiteSpace: "nowrap", color: bill.balance > 0.005 ? "#b91c1c" : "#166534", fontWeight: "800" }}>₹{bill.balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                              <td rowSpan={bill.items.length} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>
                                <button type="button" disabled={bill.balance <= 0.005 || !bill.supplierId} onClick={() => openPoPaymentForm({ supplierId: bill.supplierId, supplierName: bill.supplierName, balanceAmount: bill.balance }, bill.purchaseOrderId)} style={{ border: "1px solid #bbf7d0", background: bill.balance > 0.005 ? "#f0fdf4" : "#f1f5f9", color: bill.balance > 0.005 ? "#15803d" : "#94a3b8", padding: "6px 8px", borderRadius: "6px", cursor: bill.balance > 0.005 ? "pointer" : "not-allowed", fontSize: "10px", fontWeight: "800" }}>{bill.balance > 0.005 ? "Record Payment" : "Paid"}</button>
                              </td>
                            </>}
                          </tr>
                        )) : (
                          <tr key={bill.key}>
                            {!vendorCellShown && <td rowSpan={rowCount + 1} style={{ padding: "7px 4px", border: "1px solid #cbd5e1", fontWeight: "800", verticalAlign: "top", overflowWrap: "anywhere" }}>{vendor.vendorName}</td>}
                            <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{bill.invoiceNumber}</td><td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", fontWeight: 800, color: "#4f46e5" }}>{bill.poNumber}</td><td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>{bill.date ? new Date(bill.date).toLocaleDateString("en-GB") : "—"}</td><td colSpan={6} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", color: "#64748b" }}>No line items</td>
                          </tr>
                        ))}
                        <tr style={{ background: "#f8fafc", fontWeight: "800" }}>
                          <td colSpan={6} style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center" }}>BILL TOTAL</td>
                          <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center" }}>₹{vendor.total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td colSpan={2} style={{ border: "1px solid #cbd5e1" }} />
                          <td style={{ border: "1px solid #cbd5e1" }} />
                          <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center" }}>PAID ₹{vendor.paid.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                          <td style={{ padding: "6px 4px", border: "1px solid #cbd5e1", overflowWrap: "anywhere", textAlign: "center", color: vendor.balance > 0.005 ? "#b91c1c" : "#166534" }}>DUE ₹{vendor.balance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                          <td style={{ border: "1px solid #cbd5e1" }} />
                        </tr>
                      </React.Fragment>
                    );
                  }) : (
                    <tr><td colSpan={13} style={{ padding: "40px", textAlign: "center", color: "#94a3b8" }}>{view === "payments" ? "No bills with recorded payments found for this date range." : "No unpaid bills found for this date range."}</td></tr>
                  )}
                </tbody>
                {displayedBills.length > 0 && (
                  <tfoot><tr style={{ background: "#e2e8f0", fontWeight: "900" }}>
                    <td colSpan={6} style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "center" }}>GRAND TOTAL</td>
                    <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "center" }}>₹{billsGrandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td colSpan={3} style={{ border: "1px solid #cbd5e1" }} />
                    <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "center" }}>PAID ₹{displayedBills.reduce((sum, vendor) => sum + vendor.paid, 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td style={{ padding: "12px", border: "1px solid #cbd5e1", textAlign: "center", color: "#b91c1c" }}>DUE ₹{displayedBills.reduce((sum, vendor) => sum + vendor.balance, 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</td>
                    <td style={{ border: "1px solid #cbd5e1" }} />
                  </tr></tfoot>
                )}
              </table>
            </div>
            <div style={{ display: "flex", gap: "18px", flexWrap: "wrap", marginTop: "14px", fontSize: "11px", color: "#64748b" }}>
              <span><strong style={{ color: "#dc2626" }}>▲ UP</strong> Price increased</span>
              <span><strong style={{ color: "#15803d" }}>▼ DOWN</strong> Price decreased</span>
              <span><strong style={{ color: "#ca8a04" }}>● SAME</strong> No price change</span>
              <span>NEW = No previous purchase price found</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* SUPPLIER FORM MODAL */}
      {showSupplierForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <form
            onSubmit={saveSupplier}
            style={{
              width: "100%",
              maxWidth: "650px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: "20px",
              padding: "28px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "5px",
              }}
            >
              <h2 style={{ margin: 0, color: "#0f172a" }}>
                {editingSupplier ? "Edit Supplier" : "Add Supplier"}
              </h2>

              <button
                type="button"
                onClick={() => setShowSupplierForm(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  cursor: "pointer",
                  color: "#334155"
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "16px",
              }}
            >
              {[
                ["name", "Supplier Name", true],
                ["contactPerson", "Contact Person"],
                ["mobile", "Mobile Number"],
                ["email", "Email"],
                ["gstNumber", "GST Number"],
              ].map(([name, label, required]) => (
                <div key={name}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "11px",
                      fontWeight: "800",
                      color: "#475569",
                      marginBottom: "7px",
                    }}
                  >
                    {label} {required ? "*" : ""}
                  </label>

                  <input
                    name={name}
                    type="text"
                    value={supplierForm[name]}
                    onChange={handleSupplierFormChange}
                    required={Boolean(required)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "11px",
                      border: "1px solid #e2e8f0",
                      borderRadius: "9px",
                      outline: "none",
                    }}
                  />
                </div>
              ))}

              <div style={{ gridColumn: "1 / -1" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: "800",
                    color: "#475569",
                    marginBottom: "7px",
                  }}
                >
                  Address
                </label>

                <textarea
                  name="address"
                  value={supplierForm.address}
                  onChange={handleSupplierFormChange}
                  rows={2}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "11px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "9px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: "800",
                    color: "#475569",
                    marginBottom: "7px",
                  }}
                >
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={supplierForm.notes}
                  onChange={handleSupplierFormChange}
                  rows={3}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "11px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "9px",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "12px",
                marginTop: "24px",
              }}
            >
              <button
                type="button"
                onClick={() => setShowSupplierForm(false)}
                style={{
                  padding: "12px 20px",
                  border: "1px solid #e2e8f0",
                  background: "#fff",
                  borderRadius: "10px",
                  fontWeight: "700",
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={savingSupplier}
                style={{
                  padding: "12px 22px",
                  border: "none",
                  background: "#6366f1",
                  color: "#fff",
                  borderRadius: "10px",
                  fontWeight: "800",
                  cursor: savingSupplier ? "not-allowed" : "pointer",
                  opacity: savingSupplier ? 0.7 : 1,
                }}
              >
                {savingSupplier
                  ? "Saving..."
                  : editingSupplier
                  ? "Update Supplier"
                  : "Save Supplier"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PREMIUM SUPPLIER PAYMENT MODAL */}
      {showBillGenerator && activePO && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ width: "min(620px, 96vw)", maxHeight: "85vh", overflowY: "auto", background: "#fff", borderRadius: 16, padding: 22 }}>
            <h3 style={{ margin: "0 0 14px", color: "#0f172a" }}>Generate Vendor Bill</h3>
            <label style={{ display: "block", fontSize: 11, fontWeight: 800, marginBottom: 6 }}>BILL NUMBER</label>
            <input value={billNumberDraft} onChange={(e) => setBillNumberDraft(e.target.value)} placeholder="Enter actual vendor bill number" style={{ width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 14 }} />
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><strong>Select stock items (one supplier per bill)</strong><button type="button" onClick={() => { const billed = new Set((activePO.generatedBills || []).flatMap(b => (b.items || []).map(i => String(i.stockItemId?._id || i.stockItemId)))); const remaining = (activePO.items || []).filter(item => !billed.has(String(item.stockItemId?._id || item.stockItemId))); const firstSupplier = remaining.length ? getPOItemSupplierKey(remaining[0]) : null; setSelectedBillItemIds(remaining.filter(item => getPOItemSupplierKey(item) === firstSupplier).map(item => String(item.stockItemId?._id || item.stockItemId))); }}>Select all remaining from first supplier</button></div>
            {(activePO.items || []).map((item) => { const id = String(item.stockItemId?._id || item.stockItemId); const billed = (activePO.generatedBills || []).some(b => (b.items || []).some(i => String(i.stockItemId?._id || i.stockItemId) === id)); const supplierId = getPOItemSupplierKey(item); const supplierName = item.supplierId?.name || activePO.supplierId?.name || suppliers.find((supplier) => String(supplier._id) === supplierId)?.name || "Unassigned Supplier"; return <label key={id} style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 0", borderBottom: "1px solid #f1f5f9", color: billed ? "#94a3b8" : "#334155" }}><input type="checkbox" disabled={billed} checked={!billed && selectedBillItemIds.includes(id)} onChange={(e) => setSelectedBillItemIds((prev) => e.target.checked ? [...prev, id] : prev.filter(x => x !== id))} /><span style={{ flex: 1 }}><strong>{item.stockItemId?.name || getStockDetails(id).name}</strong><small style={{ display: "block", color: "#64748b", marginTop: 2 }}>{supplierName}</small></span><span>₹{Number(item.amount || 0).toLocaleString("en-IN")}</span>{billed ? <small>Already billed</small> : null}</label>; })}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}><button type="button" onClick={() => setShowBillGenerator(false)} style={{ padding: "9px 14px", border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff" }}>Cancel</button><button type="button" disabled={savingBill || !billNumberDraft.trim() || !selectedBillItemIds.length} onClick={generateSelectedBill} style={{ padding: "9px 14px", border: 0, borderRadius: 8, background: "#4f46e5", color: "#fff", fontWeight: 800 }}>{savingBill ? "Generating..." : `Generate Bill (${selectedBillItemIds.length})`}</button></div>
          </div>
        </div>
      )}

      {showPaymentForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            style={{
              width: "100%",
              maxWidth: "480px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: "22px",
              boxShadow: "0 25px 80px rgba(0,0,0,0.3)",
              fontFamily: "Arial, sans-serif",
              animation: "paymentPopup 0.25s ease-out",
            }}
          >
            <div
              style={{
                padding: "25px 28px",
                background: "linear-gradient(135deg, #4338ca, #7c3aed)",
                color: "white",
                borderRadius: "22px 22px 0 0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: "10px", opacity: 0.85 }}>
                  {poPaymentTarget?.isSupplierWide ? "SUPPLIER PAYMENT" : "PURCHASE ORDER"}
                </div>
                <h2
                  style={{
                    fontSize: "23px",
                    fontWeight: "800",
                    margin: "7px 0 0",
                  }}
                >
                  Record Payment
                </h2>
                <p style={{ fontSize: "13px", margin: "6px 0 0", opacity: 0.85 }}>
                  {poPaymentTarget?.isSupplierWide
                    ? `Record a payment for ${poPaymentTarget.supplierName}`
                    : "Enter payment transaction details"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowPaymentForm(false)}
                disabled={savingPayment}
                style={{
                  border: "1px solid rgba(255,255,255,0.4)",
                  background: "rgba(255,255,255,0.15)",
                  color: "white",
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  fontSize: "20px",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: "28px" }}>
              <div style={{ display: "grid", gap: "19px" }}>
                <div>
                  <label style={paymentLabelStyle}>
                    Payment Amount *
                  </label>
                  <div style={{ position: "relative" }}>
                    <span style={{
                      position: "absolute",
                      left: "14px",
                      top: "13px",
                      color: "#64748b",
                      fontWeight: "700",
                    }}>
                      ₹
                    </span>
                    <input
                      type="number"
                      min="1"
                      value={paymentForm.amount}
                      onChange={(e) =>
                        handlePaymentFormChange("amount", e.target.value)
                      }
                      placeholder="Enter payment amount"
                      style={{
                        ...paymentInputStyle,
                        paddingLeft: "32px",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={paymentLabelStyle}>Payment Date</label>
                  <input
                    type="date"
                    value={paymentForm.paidAt}
                    onChange={(e) =>
                      handlePaymentFormChange("paidAt", e.target.value)
                    }
                    style={paymentInputStyle}
                  />
                </div>

                <div>
                  <label style={paymentLabelStyle}>Payment Method</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      handlePaymentFormChange("method", e.target.value)
                    }
                    style={paymentInputStyle}
                  >
                    {["Cash", "UPI", "Bank Transfer", "Cheque", "Other"].map(
                      (method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label style={paymentLabelStyle}>
                    Transaction Reference
                  </label>
                  <input
                    value={paymentForm.reference}
                    onChange={(e) =>
                      handlePaymentFormChange("reference", e.target.value)
                    }
                    placeholder="Enter transaction reference"
                    style={paymentInputStyle}
                  />
                </div>

                <div>
                  <label style={paymentLabelStyle}>Notes</label>
                  <textarea
                    value={paymentForm.notes}
                    onChange={(e) =>
                      handlePaymentFormChange("notes", e.target.value)
                    }
                    rows={3}
                    placeholder="Add optional notes..."
                    style={{
                      ...paymentInputStyle,
                      resize: "vertical",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "27px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  disabled={savingPayment}
                  style={{
                    padding: "12px 20px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "10px",
                    background: "#f8fafc",
                    color: "#334155",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={savePoPayment}
                  disabled={savingPayment}
                  style={{
                    padding: "12px 22px",
                    border: "none",
                    borderRadius: "10px",
                    background: savingPayment
                      ? "#94a3b8"
                      : "linear-gradient(135deg, #059669, #10b981)",
                    color: "white",
                    fontWeight: "800",
                    cursor: savingPayment ? "not-allowed" : "pointer",
                    boxShadow: "0 5px 14px rgba(16,185,129,0.25)",
                  }}
                >
                  {savingPayment ? "Saving..." : "✓ Save Payment"}
                </button>
              </div>
            </div>
          </div>

          <style>{`
            @keyframes paymentPopup {
              from {
                opacity: 0;
                transform: translateY(15px) scale(0.96);
              }
              to {
                opacity: 1;
                transform: translateY(0) scale(1);
              }
            }
          `}</style>
        </div>
      )}

      {/* BULK PAYMENT MODAL */}
      {showBulkPayment && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15,23,42,0.55)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 9999,
          padding: "20px",
        }}>
          <div style={{
            width: "100%",
            maxWidth: "720px",
            maxHeight: "90vh",
            overflowY: "auto",
            background: "#fff",
            borderRadius: "14px",
            padding: "22px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "18px",
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px" }}>
                  Multiple Purchase Order Payment
                </h3>
                <p style={{
                  margin: "5px 0 0",
                  color: "#64748b",
                  fontSize: "11px",
                }}>
                  Enter one total amount. It will be automatically allocated across the selected orders.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowBulkPayment(false)}
                disabled={savingBulkPayment}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "7px",
                  padding: "7px 11px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {(() => {
              const selected = Object.values(selectedBulkPOs).sort(
                (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
              );

              const totalSelected = selected.reduce(
                (sum, po) => sum + po.totalAmount,
                0
              );

              const totalBalance = selected.reduce(
                (sum, po) => sum + po.balanceAmount,
                0
              );

              const totalPaying = Number(paymentForm.amount || 0);
              let remainingPreview = Math.max(0, totalPaying);
              const previewAllocations = selected.map((po) => {
                const allocated = Math.min(
                  Number(po.balanceAmount || 0),
                  remainingPreview
                );
                remainingPreview = Math.max(0, remainingPreview - allocated);
                return { ...po, allocatedAmount: allocated };
              });

            
  return (
                <>
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "900", color: "#334155" }}>
                      TOTAL PAYMENT AMOUNT *
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "6px" }}>
                      <span style={{ fontWeight: "900", color: "#64748b" }}>₹</span>
                      <input
                        type="number"
                        min="0.01"
                        max={totalBalance}
                        step="0.01"
                        value={paymentForm.amount}
                        onChange={(e) => handlePaymentFormChange("amount", e.target.value)}
                        placeholder="Enter one total payment amount"
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "11px 12px",
                          border: "1px solid #cbd5e1",
                          borderRadius: "8px",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                    <div style={{ fontSize: "10px", color: "#64748b", marginTop: "5px" }}>
                      Maximum payable: ₹{totalBalance.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "10px",
                    marginBottom: "18px",
                  }}>
                    {[
                      ["SELECTED PO TOTAL", totalSelected, "#2563eb"],
                      ["OUTSTANDING", totalBalance, "#dc2626"],
                      ["PAYING NOW", totalPaying, "#059669"],
                    ].map(([label, amount, color]) => (
                      <div key={label} style={{
                        padding: "11px",
                        background: "#f8fafc",
                        borderRadius: "8px",
                      }}>
                        <div style={{
                          fontSize: "9px",
                          color: "#64748b",
                          fontWeight: "800",
                        }}>
                          {label}
                        </div>
                        <strong style={{
                          display: "block",
                          marginTop: "5px",
                          fontSize: "14px",
                          color,
                        }}>
                          ₹{Number(amount).toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "9px",
                    overflow: "hidden",
                  }}>
                    <div style={{
                      display: "grid",
                      gridTemplateColumns: "1.5fr 1fr 1fr",
                      padding: "10px",
                      background: "#f1f5f9",
                      fontSize: "10px",
                      fontWeight: "900",
                      color: "#475569",
                    }}>
                      <span>PURCHASE ORDER</span>
                      <span>OUTSTANDING</span>
                      <span>ALLOCATED PAYMENT</span>
                    </div>

                    {previewAllocations.map((po, index) => (
                      <div key={po.poKey} style={{
                        display: "grid",
                        gridTemplateColumns: "1.5fr 1fr 1fr",
                        alignItems: "center",
                        gap: "8px",
                        padding: "10px",
                        borderTop: "1px solid #e2e8f0",
                      }}>
                        <div>
                          <strong style={{
                            fontSize: "11px",
                            color: "#1e293b",
                          }}>
                            {index + 1}. {po.indentNo}
                          </strong>
                          <div style={{
                            fontSize: "9px",
                            color: "#94a3b8",
                          }}>
                            {po.date
                              ? new Date(po.date).toLocaleDateString("en-GB")
                              : "-"}
                          </div>
                        </div>

                        <strong style={{
                          fontSize: "11px",
                          color: "#dc2626",
                        }}>
                          ₹{po.balanceAmount.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                          })}
                        </strong>

                        <strong style={{
                          fontSize: "11px",
                          color: "#059669",
                        }}>
                          ₹{po.allocatedAmount.toLocaleString("en-IN", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}

            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "12px",
              marginTop: "18px",
            }}>
              <div>
                <label style={{ fontSize: "10px", fontWeight: "800" }}>
                  PAYMENT METHOD
                </label>
                <select
                  value={paymentForm.method}
                  onChange={(e) =>
                    handlePaymentFormChange("method", e.target.value)
                  }
                  style={{
                    width: "100%",
                    padding: "9px",
                    marginTop: "5px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                  }}
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "10px", fontWeight: "800" }}>
                  PAYMENT DATE
                </label>
                <input
                  type="date"
                  value={paymentForm.paidAt}
                  onChange={(e) =>
                    handlePaymentFormChange("paidAt", e.target.value)
                  }
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px",
                    marginTop: "5px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "10px", fontWeight: "800" }}>
                  REFERENCE NUMBER
                </label>
                <input
                  value={paymentForm.reference}
                  onChange={(e) =>
                    handlePaymentFormChange("reference", e.target.value)
                  }
                  placeholder="Transaction / cheque number"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px",
                    marginTop: "5px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "10px", fontWeight: "800" }}>
                  NOTES
                </label>
                <input
                  value={paymentForm.notes}
                  onChange={(e) =>
                    handlePaymentFormChange("notes", e.target.value)
                  }
                  placeholder="Payment notes"
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px",
                    marginTop: "5px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "7px",
                  }}
                />
              </div>
            </div>

            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              marginTop: "22px",
            }}>
              <button
                type="button"
                onClick={() => setShowBulkPayment(false)}
                disabled={savingBulkPayment}
                style={{
                  padding: "10px 16px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "7px",
                  background: "#fff",
                  cursor: "pointer",
                  color: "red"
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveBulkPayment}
                disabled={savingBulkPayment || !Number(paymentForm.amount) || Number(paymentForm.amount) <= 0 || Number(paymentForm.amount) > Object.values(selectedBulkPOs).reduce((sum, po) => sum + Number(po.balanceAmount || 0), 0) + 0.001}
                style={{
                  padding: "10px 20px",
                  border: "none",
                  borderRadius: "7px",
                  background: "#059669",
                  color: "#fff",
                  fontWeight: "900",
                  cursor: "pointer",
                }}
              >
                {savingBulkPayment ? "Processing..." : "Confirm Payment"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};