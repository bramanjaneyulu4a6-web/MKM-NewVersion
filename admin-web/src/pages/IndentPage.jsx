
import { useEffect, useMemo, useState, useCallback } from "react";
import { api } from "../api.js";
import { useToast } from "../toast.jsx";
import * as XLSX from "xlsx-js-style";
import { 
  Search, FileSpreadsheet, CheckCircle2, Inbox, 
  ClipboardList, PlusCircle, RefreshCw, X, Save 
} from "lucide-react";

const FIXED_GODOWN_ORDER = [
  "MINDS",
  "INDUS BOYS",
  "INDUS GIRLS",
  "MONTE",
  "BAKERY",
  "A-Camp"
];


const sortGodowns = (godownNames) => {
  const uniqueNames = [...new Set(
    godownNames.filter(Boolean)
  )];

  return uniqueNames.sort((a, b) => {
    const indexA = FIXED_GODOWN_ORDER.findIndex(
      name => name.toLowerCase() === a.toLowerCase()
    );

    const indexB = FIXED_GODOWN_ORDER.findIndex(
      name => name.toLowerCase() === b.toLowerCase()
    );

    // Both are fixed godowns
    if (indexA !== -1 && indexB !== -1) {
      return indexA - indexB;
    }

    // A is fixed, B is newly created
    if (indexA !== -1) return -1;

    // B is fixed, A is newly created
    if (indexB !== -1) return 1;

    // Both are newly created → alphabetical
    return a.localeCompare(b);
  });
};


const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};
export const IndentPage = () => {
  const { showToast } = useToast();
  const [fromDate, setFromDate] = useState("");
const [toDate, setToDate] = useState("");
  // View State
  const [view, setView] = useState("history"); 
  const [tab, setTab] = useState("stock-items");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Data State
const [stockItems, setStockItems] = useState([]);
const [indents, setIndents] = useState([]);
const [indentRequests, setIndentRequests] = useState([]);
const [godowns, setGodowns] = useState([]);
  const [selectedItems, setSelectedItems] = useState({});
  const [selectedId, setSelectedId] = useState(null);

  // --- Editing State for Requests ---
  const [editingRequest, setEditingRequest] = useState(null);
  const [selectedProductIds, setSelectedProductIds] = useState({});
  const [productGodownQty, setProductGodownQty] = useState({});
  // --- Request Display Mode ---
const [requestDisplayMode, setRequestDisplayMode] = useState("products");
const [showGodownEditor, setShowGodownEditor] = useState(false);
const [additionalGodownIds, setAdditionalGodownIds] = useState([]);
const [additionalGodownQty, setAdditionalGodownQty] = useState({});
const [selectedAdditionalGodown, setSelectedAdditionalGodown] = useState("");

const [additionalAllocations, setAdditionalAllocations] = useState([
  {
    rowId: 1,
    stockItemId: "",
    godownId: "",
    approvedQty: ""
  }
]);

  // --- Data Loading ---
  const load = useCallback(async () => {
    try {
      const [itemsRes, indentRes, godownsRes] = await Promise.all([
  api.get("/inventory/stock-items"),
  api.get("/procurement/indents"),
  api.get("/inventory/godowns")
]);
      setStockItems(itemsRes.data || []);
      setGodowns(godownsRes.data || []);
      const sorted = (indentRes.data || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setIndents(sorted);
      if (sorted.length > 0 && !selectedId) setSelectedId(sorted[0]._id);
    } catch (error) {
      showToast("Failed to load data", "error");
    }
  }, [showToast, selectedId]);

  const fetchIndentRequests = useCallback(async () => {
    try {
      const res = await api.get("/indent-requests");
      setIndentRequests(res.data || []);
    } catch (error) {
      showToast("Failed to fetch requests", "error");
    }
  }, [showToast]);

  useEffect(() => { 
    load(); 
    if (view === "requests") fetchIndentRequests();
  }, [load, fetchIndentRequests, view]);

  // --- Helper Functions ---
  const getUnitSymbol = (item) => {
    if (item.stockItemId?.unitId?.symbol) return item.stockItemId.unitId.symbol;
    if (item.unitId?.symbol) return item.unitId.symbol;
    const id = item.stockItemId?._id || item.stockItemId;
    const found = stockItems.find(s => s._id === id);
    return found?.unitId?.symbol || "";
  };

  const formatQty = (value) => {
  const num = Number(value || 0);
  return Number(num.toFixed(3)).toString();
};
  const getItemName = (item) => {
    if (item.stockItemId?.name) return item.stockItemId.name;
    const id = item.stockItemId?._id || item.stockItemId;
    const found = stockItems.find(s => s._id === id);
    return found ? found.name : "Unknown Product";
  };


  const getGroupName = (item) => {
    if (item.stockItemId?.stockGroupId?.name) return item.stockItemId.stockGroupId.name;
    if (item.stockGroupId?.name) return item.stockGroupId.name;
    const id = item.stockItemId?._id || item.stockItemId;
    const found = stockItems.find(s => s._id === id);
    return found?.stockGroupId?.name || "General";
  };
const handleDownloadAllConsumptionsExcel = () => {
  if (!processedRows.length) {
    return;
  }

  const groupedByDate = {};

  processedRows.forEach(cons => {
    const date = new Date(cons.createdAt)
      .toISOString()
      .split("T")[0];

    if (!groupedByDate[date]) {
      groupedByDate[date] = [];
    }

    groupedByDate[date].push(cons);
  });

  const aoa = [];

  aoa.push(["MONTESSORI CONSUMPTION REPORT"]);
  aoa.push([]);

  Object.keys(groupedByDate)
    .sort((a, b) => new Date(b) - new Date(a))
    .forEach(date => {

      const consumptions = groupedByDate[date];

      const godowns = [
        ...new Set(
          consumptions.map(
            c => c.godownId?.name || "General"
          )
        )
      ];

      const itemMap = {};

      consumptions.forEach(cons => {
        const godown =
          cons.godownId?.name || "General";

        cons.items.forEach(item => {

          const id = String(
  item.stockItemId?._id ||
  item.stockItemId ||
  ""
);

          if (!itemMap[id]) {
            itemMap[id] = {
              name:
                item.stockItemId?.name ||
                "Unknown",
              group: getGroupName(item),
              unit:
                item.stockItemId?.unitId?.symbol ||
                "",
              total: 0,
              godowns: {}
            };
          }

          const qty =
            Number(item.qtyBaseUnit || 0);

          itemMap[id].total += qty;

          if (!itemMap[id].godowns[godown]) {
            itemMap[id].godowns[godown] = 0;
          }

          itemMap[id].godowns[godown] += qty;
        });
      });

      aoa.push([`DATE: ${date}`]);

      const header = [
        "S.No",
        "Stock Item",
        "Stock Group",
        "Unit",
        "Total Consumed"
      ];

      godowns.forEach(g => {
        header.push(g);
      });

      aoa.push(header);

      Object.values(itemMap).forEach(
        (item, index) => {

          const row = [
            index + 1,
            item.name,
            item.group,
            item.unit,
            item.total
          ];

          godowns.forEach(g => {
            row.push(
              item.godowns[g] || 0
            );
          });

          aoa.push(row);
        }
      );

      aoa.push([]);
    });

  const ws =
    XLSX.utils.aoa_to_sheet(aoa);

  const maxCols =
    Math.max(...aoa.map(r => r.length));

  ws["!merges"] = [
    {
      s: { r: 0, c: 0 },
      e: { r: 0, c: maxCols - 1 }
    }
  ];

  // Main title style
  if (ws["A1"]) {
    ws["A1"].s = {
      font: {
        bold: true,
        sz: 16,
        color: { rgb: "FFFFFF" }
      },
      fill: {
        fgColor: {
          rgb: "4F46E5"
        }
      }
    };
  }

  Object.keys(ws).forEach(cell => {

    if (
      ws[cell]?.v &&
      String(ws[cell].v).startsWith("DATE:")
    ) {
      ws[cell].s = {
        font: {
          bold: true,
          color: { rgb: "FFFFFF" }
        },
        fill: {
          fgColor: {
            rgb: "2563EB"
          }
        }
      };
    }

    if (ws[cell]?.v === "S.No") {

      const rowNo =
        cell.match(/\d+/)[0];

      for (
        let i = 0;
        i < maxCols;
        i++
      ) {

        const col =
          XLSX.utils.encode_col(i);

        const ref =
          `${col}${rowNo}`;

        if (ws[ref]) {
          ws[ref].s = {
            font: {
              bold: true,
              color: {
                rgb: "FFFFFF"
              }
            },
            fill: {
              fgColor: {
                rgb: "16A34A"
              }
            }
          };
        }
      }
    }
  });

 

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Consumption"
  );

  XLSX.writeFile(
    wb,
    fromDate || toDate
      ? `Consumption_${fromDate || "start"}_to_${toDate || "end"}.xlsx`
      : "Consumption_Report.xlsx"
  );
};


const handleDownloadAllRequestsExcel = (mode = "products") => {
  if (!productWiseRows.length) {
    return showToast(
      "No product requests available for the selected period",
      "info"
    );
  }

  const wb = XLSX.utils.book_new();

  // Use exactly the same godown order as Product-wise screen
  const branchNames = requestBranchNames;
  // Different heading colors for each godown
const GODOWN_COLORS = [
  "2563EB", // Blue
  "7C3AED", // Purple
  "0891B2", // Cyan
  "D97706", // Orange
  "059669", // Green
  "DB2777", // Pink
  "475569", // Slate
  "DC2626", // Red
  "4F46E5", // Indigo
  "0D9488"  // Teal
];


const getGodownColor = (index) =>
  GODOWN_COLORS[index % GODOWN_COLORS.length];

  const formatDate = (date) => {
    if (!date) return "Start";

    const [year, month, day] = date.split("-");
    return `${day}-${month}-${year}`;
  };

  const dateRange = fromDate || toDate
    ? `${formatDate(fromDate)} TO ${toDate ? formatDate(toDate) : "End"}`
    : formatDate(new Date().toISOString().split("T")[0]);

  const aoa = [];

  aoa.push(["PRODUCT-WISE INDENT REQUEST REPORT"]);
  aoa.push([`DATE RANGE: ${dateRange}`]);
  aoa.push([]);

  // Same columns and order as Product-wise screen
const headers = [
  "S.NO",
  "PRODUCT",
  "CATEGORY",
  "APPROVED / REQUESTED"
];

if (mode === "products") {
  headers.push("RECEIVED");
}

branchNames.forEach(branch => {
  headers.push(`${branch} - APPROVED / REQUESTED`);

  if (mode === "products") {
    headers.push(`${branch} - RECEIVED`);
  }
});

  aoa.push(headers);

  // Use the exact rows displayed on the screen
  productWiseRows.forEach((product, index) => {
    const row = [
  index + 1,
  product.name,
  product.group,
  Number(product.requestedTotal.toFixed(3))
];

if (mode === "products") {
  row.push(Number(product.receivedTotal.toFixed(3)));
}

branchNames.forEach(branch => {
  const data = product.branches[branch];

  row.push(
    Number((data?.requested || 0).toFixed(3))
  );

  if (mode === "products") {
    row.push(Number((data?.received || 0).toFixed(3)));
  }
});

    aoa.push(row);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  const lastCol = headers.length - 1;

  // Column widths
  ws["!cols"] = [
    { wch: 8 },
    { wch: 30 },
    { wch: 20 },
    { wch: 20 },
    { wch: 15 },
    ...branchNames.flatMap(() =>
  mode === "products"
    ? [{ wch: 22 }, { wch: 16 }]
    : [{ wch: 22 }]
)
  ];

  // Merge title and date rows
  ws["!merges"] = [
    {
      s: { r: 0, c: 0 },
      e: { r: 0, c: lastCol }
    },
    {
      s: { r: 1, c: 0 },
      e: { r: 1, c: lastCol }
    }
  ];

  // Title styling
  if (ws["A1"]) {
    ws["A1"].s = {
      font: {
        bold: true,
        sz: 16,
        color: { rgb: "FFFFFF" }
      },
      fill: {
        fgColor: { rgb: "1E3A8A" }
      },
      alignment: {
        horizontal: "center",
        vertical: "center"
      }
    };
  }

  // Date styling
  if (ws["A2"]) {
    ws["A2"].s = {
      font: {
        bold: true,
        color: { rgb: "475569" }
      },
      alignment: {
        horizontal: "left",
        vertical: "center"
      }
    };
  }

  // Header styling
// Header styling
for (let c = 0; c <= lastCol; c++) {
  const cell = XLSX.utils.encode_cell({
    r: 3,
    c
  });

  if (!ws[cell]) continue;

  let headerColor = "047857";

  // Godown columns start from column F (index 5)
  if (c >= 5) {
    const columnsPerGodown = mode === "products" ? 2 : 1;

    const godownIndex = Math.floor(
      (c - 5) / columnsPerGodown
    );

    headerColor = getGodownColor(godownIndex);
  }

  ws[cell].s = {
    font: {
      bold: true,
      color: { rgb: "FFFFFF" },
      sz: 10
    },
    fill: {
      fgColor: { rgb: headerColor }
    },
    alignment: {
      horizontal: "center",
      vertical: "center",
      wrapText: true
    },
    border: {
      bottom: {
        style: "thin",
        color: { rgb: "D1D5DB" }
      }
    }
  };
}

  // Product row styling
  for (let r = 4; r < aoa.length; r++) {
    for (let c = 0; c <= lastCol; c++) {
      const cell = XLSX.utils.encode_cell({
        r,
        c
      });

      if (ws[cell]) {
        ws[cell].s = {
          fill: {
            fgColor: {
              rgb: r % 2 === 0 ? "F1F5F9" : "FFFFFF"
            }
          },
          alignment: {
            vertical: "center",
            horizontal: c === 1 || c === 2 ? "left" : "center"
          },
          border: {
            bottom: {
              style: "thin",
              color: { rgb: "E2E8F0" }
            }
          }
        };
      }
    }
  }

  // Row heights
  ws["!rows"] = aoa.map((row, index) => ({
    hpt: index === 0 ? 30 : index === 3 ? 35 : 23
  }));

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Product Wise Report"
  );

  const fileName = fromDate || toDate
    ? `Product_Wise_Indent_${fromDate || "start"}_to_${toDate || "end"}.xlsx`
    : "Product_Wise_Indent_Report.xlsx";

  XLSX.writeFile(wb, fileName);

  showToast(
    "Product-wise report exported successfully",
    "success"
  );
};



const handleDownloadExcel = () => {
  if (!activeIndent) return;

  const aoa = [];

  aoa.push(["INDENT REPORT"]);
  aoa.push([
    `DATE: ${new Date(activeIndent.createdAt).toLocaleDateString()}`
  ]);
  aoa.push([]);

  aoa.push([
    "Product",
    "Group",
    "Quantity",
    "Unit",
    "Price",
    "Subtotal"
  ]);

  activeIndent.items.forEach(item => {
    aoa.push([
      getItemName(item),
      getGroupName(item),
      item.orderedQty,
      getUnitSymbol(item),
      item.unitPrice,
      item.orderedQty * item.unitPrice
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
// Main title
if (ws["A1"]) {
  ws["A1"].s = {
    font: {
      bold: true,
      sz: 16,
      color: { rgb: "FFFFFF" }
    },
    fill: {
      fgColor: { rgb: "4F46E5" }
    }
  };
}
Object.keys(ws).forEach(cell => {
  if (
    cell[0] === "A" &&
    ws[cell]?.v &&
    String(ws[cell].v).startsWith("DATE:")
  ) {
    ws[cell].s = {
      font: {
        bold: true,
        color: { rgb: "FFFFFF" }
      },
      fill: {
        fgColor: { rgb: "2563EB" }
      }
    };
  }
});
Object.keys(ws).forEach(cell => {
  if (
    ws[cell]?.v === "S.No"
  ) {
    const row = cell.match(/\d+/)[0];

    ["A","B","C","D","E","F","G","H","I","J","K","L","M","N","O"]
      .forEach(col => {
        const headerCell = `${col}${row}`;

        if (ws[headerCell]) {
          ws[headerCell].s = {
            font: {
              bold: true,
              color: { rgb: "FFFFFF" }
            },
            fill: {
              fgColor: { rgb: "16A34A" }
            }
          };
        }
      });
  }
});  
  ws["!cols"] = [
    { wch: 25 },
    { wch: 20 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 15 }
  ];

   const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Indent Report"
  );

  const fileName =
    `Indent_${activeIndent.indentNo || activeIndent._id}.xlsx`;

  XLSX.writeFile(wb, fileName);

  showToast("Excel exported successfully", "success");
};

  const handleStatusUpdate = async (id, newStatus) => {
    try {
      if (newStatus === 'purchased') {
        await api.post(`/procurement/indents/${id}/mark-purchased`);
      } else {
        await api.patch(`/indents/${id}`, { status: newStatus });
      }
      showToast(`Indent marked as ${newStatus}`, "success");
      load();
    } catch (error) {
      showToast("Failed to update status", "error");
    }
  };
const submitIndent = async () => {
  const itemsToSubmit = Object.keys(selectedItems)
    .filter(id => selectedItems[id].checked)
    .map(id => {
      const state = selectedItems[id];

      const godownQuantities = orderedGodowns.map(godown => ({
        godownId: godown._id,
        approvedQty: Number(
          state.godownQuantities?.[godown._id] || 0
        )
      }));

      const orderedQty = godownQuantities.reduce(
        (sum, entry) => sum + entry.approvedQty,
        0
      );

      return {
        stockItemId: id,
        godownQuantities,
        orderedQty,
        unitPrice: Number(state.price || 0),
        amount: orderedQty * Number(state.price || 0)
      };
    })
    .filter(item => item.orderedQty > 0);

  if (itemsToSubmit.length === 0) {
    return showToast("Select items with godown quantities", "info");
  }

  try {
    await api.post("/procurement/indents", {
      items: itemsToSubmit
    });

    showToast("Indent submitted successfully", "success");
    setSelectedItems({});
    setView("history");
    load();
  } catch (error) {
    console.error("Indent submission error:", error);
    showToast("Submission failed", "error");
  }
};
const handleAddAdditionalGodown = () => {
  if (!selectedAdditionalGodown) {
    return showToast("Select a godown first.", "info");
  }

  setAdditionalGodownIds(previous => [
    ...previous,
    selectedAdditionalGodown
  ]);

  setSelectedAdditionalGodown("");
};


const handleConvertToIndentLog = async () => {
  const selected = productWiseRows.filter(
    product => selectedProductIds[product.id]
  );

  if (!selected.length) {
    return showToast(
      "Select at least one product using its checkbox.",
      "info"
    );
  }

  try {
    const items = selected.map(product => {
      // 1. Existing user-request godown quantities
      const userRequestEntries = Object.values(product.branches).map(
        branch => {
          const rawQty =
            productGodownQty[
              `${product.id}:${branch.godownId}`
            ] ?? branch.requested;

          return {
            godownId: branch.godownId,
            qty: Number(rawQty),
            source: "user-request"
          };
        }
      );

      // 2. Additional godown quantities entered by admin
      const adminCreatedEntries = additionalGodownIds.map(
        godownId => {
          const rawQty =
            additionalGodownQty[
              `${product.id}:${godownId}`
            ] ?? 0;

          return {
            godownId,
            qty: Number(rawQty),
            source: "admin-created"
          };
        }
      );

      // 3. Combine both allocation types
      const allEntries = [
        ...userRequestEntries,
        ...adminCreatedEntries
      ];

      return {
        stockItemId: product.id,
        godownQuantities: allEntries
      };
    });

    // 4. Validate all entered quantities
    for (const item of items) {
      for (const entry of item.godownQuantities) {
        if (
          !entry.godownId ||
          !Number.isFinite(entry.qty) ||
          entry.qty < 0
        ) {
          return showToast(
            "Enter valid non-negative quantities for all godowns.",
            "error"
          );
        }
      }

      // Ignore zero quantities
      item.godownQuantities = item.godownQuantities.filter(
  (entry) =>
    entry.source === "user-request" ||
    Number(entry.qty) > 0
)

      if (!item.godownQuantities.length) {
        return showToast(
          "Enter a positive quantity for at least one godown for every selected product.",
          "error"
        );
      }

      // Prevent duplicate godown allocations for the same product
      const godownIds = item.godownQuantities.map(
        entry => String(entry.godownId)
      );

      if (new Set(godownIds).size !== godownIds.length) {
        return showToast(
          "Duplicate godown allocation found for a product.",
          "error"
        );
      }
    }

    // 5. Submit both user-request and admin-created allocations
    const response = await api.post(
      "/procurement/indents/from-approved-requests",
      { items }
    );

    showToast(
      response.data?.message ||
        "Selected products converted successfully.",
      "success"
    );

    setSelectedProductIds({});
    setProductGodownQty({});
    setAdditionalGodownIds([]);
    setAdditionalGodownQty({});

    await load();
    await fetchIndentRequests();

  } catch (error) {
    console.error(
      "CONVERT INDENT ERROR:",
      error.response?.data || error
    );

    showToast(
      error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to convert selected products.",
      "error"
    );
  }
};

const openGodownEditor = () => {
  setAdditionalAllocations([
    {
      rowId: Date.now(),
      stockItemId: "",
      godownId: "",
      approvedQty: ""
    }
  ]);

  setShowGodownEditor(true);
};

const addAllocationRow = () => {
  setAdditionalAllocations(previous => [
    ...previous,
    {
      rowId: Date.now() + previous.length,
      stockItemId: "",
      godownId: "",
      approvedQty: ""
    }
  ]);
};

const updateAllocationRow = (rowId, field, value) => {
  setAdditionalAllocations(previous =>
    previous.map(row =>
      row.rowId === rowId
        ? { ...row, [field]: value }
        : row
    )
  );
};

const removeAllocationRow = rowId => {
  setAdditionalAllocations(previous =>
    previous.filter(row => row.rowId !== rowId)
  );
};

const saveAdditionalGodowns = async () => {
  if (!activeIndent?._id) return;

  if (activeIndent.status !== "pending") {
    return showToast(
      "Additional godowns can only be added to pending indents.",
      "error"
    );
  }

  const validRows = additionalAllocations.filter(
    row =>
      row.stockItemId &&
      row.godownId &&
      row.approvedQty !== ""
  );

  if (!validRows.length) {
    return showToast(
      "Select a product, godown and quantity.",
      "info"
    );
  }

  // Validate quantities
  for (const row of validRows) {
    const qty = Number(row.approvedQty);

    if (!Number.isFinite(qty) || qty <= 0) {
      return showToast(
        "Additional godown quantities must be greater than zero.",
        "error"
      );
    }
  }

  // Prevent duplicate product + godown combinations
  const combinations = validRows.map(
    row => `${row.stockItemId}:${row.godownId}`
  );

  if (new Set(combinations).size !== combinations.length) {
    return showToast(
      "The same godown cannot be added twice for one product.",
      "error"
    );
  }

  // Check that the selected godown is not already allocated
  for (const row of validRows) {
    const indentItem = activeIndent.items.find(item => {
      const id = String(
        item.stockItemId?._id || item.stockItemId
      );

      return id === String(row.stockItemId);
    });

    const alreadyAllocated = (indentItem?.godownQuantities || []).some(
      allocation =>
        String(allocation.godownId?._id || allocation.godownId) ===
        String(row.godownId)
    );

    if (alreadyAllocated) {
      const godown = godowns.find(
        g => String(g._id) === String(row.godownId)
      );

      return showToast(
        `${godown?.name || "This godown"} is already allocated to the selected product.`,
        "error"
      );
    }
  }

  // Group new allocations product-wise.
  const newAllocationsByProduct = {};

  validRows.forEach(row => {
    if (!newAllocationsByProduct[row.stockItemId]) {
      newAllocationsByProduct[row.stockItemId] = [];
    }

    newAllocationsByProduct[row.stockItemId].push({
      godownId: row.godownId,
      approvedQty: Number(row.approvedQty)
    });
  });

  // Include existing allocations unchanged.
  // The backend preserves user-request source and requestAllocations.
  const items = activeIndent.items.map(item => {
    const stockItemId = String(
      item.stockItemId?._id || item.stockItemId
    );

    const existingAllocations = (
      item.godownQuantities || []
    ).map(allocation => ({
      godownId: String(
        allocation.godownId?._id || allocation.godownId
      ),
      approvedQty: Number(allocation.approvedQty || 0)
    }));

    const newAllocations =
      newAllocationsByProduct[stockItemId] || [];

    return {
      stockItemId,
      godownQuantities: [
        ...existingAllocations,
        ...newAllocations
      ]
    };
  });

  try {
    const response = await api.patch(
      `/procurement/indents/${activeIndent._id}/godown-quantities`,
      { items }
    );

    showToast(
      response.data?.message ||
        "Additional godowns added successfully.",
      "success"
    );

    setShowGodownEditor(false);
    setAdditionalAllocations([]);

    await load();
  } catch (error) {
    console.error(
      "ADD ADDITIONAL GODOWN ERROR:",
      error.response?.data || error
    );

    showToast(
      error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to add additional godowns.",
      "error"
    );
  }
};
  // --- Memoized Filters ---
  const filteredIndents = useMemo(() => {
    return indents.filter(i =>
      (i.indentNo?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (i._id.includes(searchTerm))
    );
  }, [indents, searchTerm]);

  const filteredStock = useMemo(() => {
    return stockItems.filter(s =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.stockGroupId?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [stockItems, searchTerm]);
  // Ordered godown objects for Create Indent table
const orderedGodowns = useMemo(() => {
  return [...godowns].sort((a, b) => {
    const names = sortGodowns([a.name, b.name]);

    return names[0] === a.name ? -1 : 1;
  });
}, [godowns]);
const filteredRequests = useMemo(() => {
  return indentRequests
    .filter(request => {
      const reqDate = getLocalDateKey(new Date(request.createdAt));
      if (fromDate && reqDate < fromDate) return false;
      if (toDate && reqDate > toDate) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}, [indentRequests, fromDate, toDate]);

// --- PRODUCT-WISE OUTSTANDING REQUEST COLLECTION ---
// All dates are included. Each item contributes only its quantity that has
// not yet been converted into an indent log.
const productWiseRows = useMemo(() => {
  const productMap = {};
  indentRequests.forEach(request => {
    if (request.status === "rejected") return; // ignore legacy rejected requests
    const godownId = String(request.godownId?._id || request.godownId || "");
    const godownName = request.godownId?.name || "Main Godown";
    (request.items || []).forEach(item => {
      if (item.status === "rejected") return; // legacy rejected items only
      const stock = item.stockItemId;
      const productId = String(stock?._id || stock || "");
      if (!productId || !godownId) return;
      const remainingQty = Math.max(
  0,
  Number(item.qtyBaseUnit || 0) -
  Number(item.convertedQty || 0) -
  Number(item.closedQty || 0)
);
      if (remainingQty <= 0) return;
      if (!productMap[productId]) {
        productMap[productId] = {
          id: productId,
          name: getItemName(item),
          group: getGroupName(item),
          unit: getUnitSymbol(item),
          requestedTotal: 0,
          branches: {}
        };
      }
      const product = productMap[productId];
      product.requestedTotal += remainingQty;
      if (!product.branches[godownId]) {
        product.branches[godownId] = { godownId, name: godownName, requested: 0 };
      }
      product.branches[godownId].requested += remainingQty;
    });
  });
  return Object.values(productMap)
    .filter(product =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.group.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}, [indentRequests, searchTerm, stockItems]);

// Branch columns come from all outstanding requests, regardless of date filters.
const requestBranches = useMemo(() => {
  const byId = new Map();
  productWiseRows.forEach(product => Object.values(product.branches).forEach(branch => {
    byId.set(branch.godownId, branch.name);
  }));
  const sortedNames = sortGodowns(Array.from(byId.values()));
  return sortedNames.map(name => ({
    name,
    id: Array.from(byId.entries()).find(([, value]) => value === name)?.[0]
  }));
}, [productWiseRows]);
const requestBranchNames = requestBranches.map(branch => branch.name);
// Admin allocations should reuse an existing godown column.
// Create a separate column only when the godown has no existing column.
const additionalGodownColumnIds = additionalGodownIds.filter(
  godownId =>
    !requestBranches.some(
      branch => String(branch.id) === String(godownId)
    )
);
// Godowns that have not submitted any outstanding request
// Godowns available for additional allocation.
// A godown can be used for multiple products.
// Only hide godowns that have already been added as extra columns.
const availableAdditionalGodowns = useMemo(() => {
  const alreadyAddedIds = new Set(
    additionalGodownIds.map(String)
  );

  return orderedGodowns.filter(godown =>
    !alreadyAddedIds.has(String(godown._id))
  );
}, [orderedGodowns, additionalGodownIds]);

  const activeIndent = useMemo(() =>
    indents.find(i => i._id === selectedId) || indents[0],
    [selectedId, indents]);

  const isConfirmed = editingRequest?.status === "confirmed";
  const headerStyle = {
  padding: "16px",
  textAlign: "left",
  fontSize: "11px",
  fontWeight: "800",
  color: "#64748b",
  borderBottom: "1px solid #e2e8f0",
  whiteSpace: "nowrap",
};

const cellStyle = {
  padding: "16px",
  fontSize: "12px",
  borderBottom: "1px solid #f1f5f9",
  whiteSpace: "nowrap",
};


  return (
    <div style={{ height: '100vh', background: '#f1f5f9', display: 'flex', flexDirection: 'column', fontFamily: "'Inter', sans-serif" }}>
      
      {/* Header Area */}
      <div style={{ padding: '20px 32px', background: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>
            <span style={{ color: '#6366f1' }}>Indents</span>
          </h1>
          
          <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '12px' }}>
            {[
  { id: 'create', label: 'Create New', icon: <PlusCircle size={14}/> },
  { id: 'requests', label: 'Requests', icon: <Inbox size={14}/> },
  { id: 'history', label: 'Logs', icon: <ClipboardList size={14}/> }
].map((btn) => (
              <button 
                key={btn.id}
                onClick={() => { setView(btn.id); setSearchTerm(""); setEditingRequest(null); }}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '10px', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer',
                  background: view === btn.id ? '#fff' : 'transparent', 
                  color: view === btn.id ? '#6366f1' : '#64748b', 
                  boxShadow: view === btn.id ? '0 4px 6px -1px rgba(0,0,0,0.1)' : 'none' 
                }}>
                {btn.icon} {btn.label}
              </button>
            ))}
          </div>
        </div>
{view === "requests" && (
  <div style={{
    display: "flex",
    gap: "8px",
    background: "#f1f5f9",
    padding: "4px",
    borderRadius: "10px"
  }}>
    <button
      onClick={() => {
        setRequestDisplayMode("products");
        setEditingRequest(null);
      }}
      style={{
        padding: "8px 14px",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "700",
        background: requestDisplayMode === "products" ? "#fff" : "transparent",
        color: requestDisplayMode === "products" ? "#6366f1" : "#64748b"
      }}
    >
      Product-wise
    </button>

    <button
      onClick={() => setRequestDisplayMode("requests")}
      style={{
        padding: "8px 14px",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "700",
        background: requestDisplayMode === "requests" ? "#fff" : "transparent",
        color: requestDisplayMode === "requests" ? "#6366f1" : "#64748b"
      }}
    >
      Request-wise
    </button>
  </div>
)}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px 10px 36px', fontSize: '13px', width: '240px', outline: 'none' }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', padding: '24px', gap: '24px' }}>
        
        {/* VIEW: HISTORY/LOGS */}
        {view === "history" && (
          <>
            <div style={{ width: '380px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '11px', fontWeight: '900', color: '#64748b', paddingLeft: '8px', letterSpacing: '0.5px' }}>RESULTS ({filteredIndents.length})</div>
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredIndents.map(r => (
                  <div key={r._id} onClick={() => setSelectedId(r._id)}
                    style={{ padding: '16px', borderRadius: '16px', cursor: 'pointer', background: selectedId === r._id ? '#fff' : 'transparent', border: selectedId === r._id ? '1px solid #6366f1' : '1px solid transparent', boxShadow: selectedId === r._id ? '0 10px 15px -3px rgba(99, 102, 241, 0.1)' : 'none', transition: 'all 0.2s' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: '700', color: selectedId === r._id ? '#6366f1' : '#1e293b' }}>{r.indentNo || `REF-${r._id.slice(-4)}`}</div>
                      <div style={{ fontSize: '11px', fontWeight: '600', color: '#94a3b8' }}>{new Date(r.createdAt).toLocaleDateString()}</div>
                    </div>
                    <div
  style={{
    fontSize: "12px",
    marginTop: "4px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  }}
>
  <span style={{ color: "#64748b" }}>
    ₹{r.totalAmount?.toLocaleString()}
  </span>

  <span
    style={{
      background:
        r.status === "pending"
          ? "#fee2e2"
          : r.status === "purchased"
          ? "#f3e8ff"
          : r.status === "stock_received"
          ? "#dcfce7"
          : "#f1f5f9",

      color:
        r.status === "pending"
          ? "#dc2626"
          : r.status === "purchased"
          ? "#9333ea"
          : r.status === "stock_received"
          ? "#16a34a"
          : "#64748b",

      padding: "2px 8px",
      borderRadius: "6px",
      fontSize: "10px",
      fontWeight: "700"
    }}
  >
    {r.status?.replaceAll("_", " ").toUpperCase()}
  </span>
</div>
                    {/* <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>₹{r.totalAmount?.toLocaleString()} • {r.status.toUpperCase()}</div> */}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, background: '#fff', borderRadius: '24px', display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
              {activeIndent ? (
                <>
                  <div style={{ padding: '40px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '10px', fontWeight: '900', color: '#6366f1', marginBottom: '6px' }}>INDENT STATUS</div>
                      <div
  style={{
    padding: "4px 12px",
    borderRadius: "6px",
    fontSize: "12px",
    fontWeight: "800",
    display: "inline-block",

    background:
      activeIndent.status === "pending"
        ? "#fee2e2"
        : activeIndent.status === "purchased"
        ? "#f3e8ff"
        : activeIndent.status === "stock_received"
        ? "#dcfce7"
        : "#f1f5f9",

    color:
      activeIndent.status === "pending"
        ? "#dc2626"
        : activeIndent.status === "purchased"
        ? "#9333ea"
        : activeIndent.status === "stock_received"
        ? "#16a34a"
        : "#64748b"
  }}
>
  {activeIndent.status?.replaceAll("_", " ").toUpperCase()}
</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '10px', fontWeight: '900', color: '#6366f1', marginBottom: '6px' }}>TOTAL VALUATION</div>
                      <div style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a' }}>₹{activeIndent.totalAmount?.toLocaleString()}</div>
                    </div>
                  </div>
                  <div style={{ flex: 1, padding: '0 40px', overflowY: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ textAlign: 'left' }}>
                          <th style={{ padding: '24px 0 12px', fontSize: '11px', fontWeight: '900', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>ITEM</th>
                          <th style={{ padding: '24px 0 12px', fontSize: '11px', fontWeight: '900', color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>GROUP</th>
                          {orderedGodowns.map(godown => (
  <th
    key={godown._id}
    style={{
      padding: '24px 10px 12px',
      fontSize: '11px',
      fontWeight: '900',
      color: '#94a3b8',
      borderBottom: '1px solid #e2e8f0',
      textAlign: 'center',
      whiteSpace: 'nowrap'
    }}
  >
    {godown.name}
  </th>
))}
<th style={{
  padding: '24px 10px 12px',
  fontSize: '11px',
  fontWeight: '900',
  color: '#94a3b8',
  borderBottom: '1px solid #e2e8f0',
  textAlign: 'center'
}}>
  TOTAL QTY
</th>
                          <th style={{ padding: '24px 0 12px', fontSize: '11px', fontWeight: '900', color: '#94a3b8', borderBottom: '1px solid #e2e8f0', textAlign: 'right' }}>SUBTOTAL</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeIndent.items.map((item, idx) => (
                          <tr key={idx}>
                            <td style={{ padding: '20px 0', borderBottom: '1px solid #f8fafc' }}>
                              <div style={{ fontWeight: '700', color: '#1e293b' }}>{getItemName(item)}</div>
                              {item.status === "rejected" && (
  <div
    style={{
      display: "inline-block",
      marginTop: "4px",
      background: "#fee2e2",
      color: "#dc2626",
      padding: "2px 8px",
      borderRadius: "6px",
      fontSize: "10px",
      fontWeight: "700"
    }}
  >
    REJECTED
  </div>
)}
                              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Unit Price: ₹{item.unitPrice}</div>
                            </td>
                            <td style={{ padding: '20px 0', borderBottom: '1px solid #f8fafc' }}>
                              <span style={{ background: '#eff6ff', color: '#3b82f6', padding: '4px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: '700', textTransform: 'uppercase' }}>
                                {getGroupName(item)}
                              </span>
                            </td>
                           {orderedGodowns.map(godown => {
  const godownEntry = (item.godownQuantities || []).find(
    entry =>
      String(entry.godownId?._id || entry.godownId) ===
      String(godown._id)
  );

  return (
    <td
      key={godown._id}
      style={{
        padding: '20px 10px',
        textAlign: 'center',
        fontWeight: '700',
        borderBottom: '1px solid #f8fafc'
      }}
    >
      {formatQty(godownEntry?.approvedQty || 0)}
    </td>
  );
})}

<td style={{
  padding: '20px 10px',
  textAlign: 'center',
  fontWeight: '800',
  borderBottom: '1px solid #f8fafc'
}}>
  {formatQty(item.orderedQty)}
  <span style={{
    fontSize: '11px',
    color: '#94a3b8',
    fontWeight: '400',
    marginLeft: '4px'
  }}>
    {getUnitSymbol(item)}
  </span>
</td>
                            <td style={{ padding: '20px 0', textAlign: 'right', fontWeight: '800', color: '#6366f1', borderBottom: '1px solid #f8fafc' }}>₹{(item.orderedQty * item.unitPrice).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ padding: '32px 40px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    <button onClick={handleDownloadExcel} style={{ background: '#10b981', border: 'none', color: '#fff', padding: '12px 24px', borderRadius: '12px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <FileSpreadsheet size={16} /> Export Excel
                    </button>
                    {activeIndent.status.toLowerCase() === 'pending' && (
                      <button onClick={() => handleStatusUpdate(activeIndent._id, 'purchased')} style={{ background: '#6366f1', border: 'none', color: '#fff', padding: '12px 24px', borderRadius: '12px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={16} /> Mark Purchased
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>Select an indent to view details</div>
              )}
            </div>
          </>
        )}

        {/* VIEW: INDENT REQUESTS (INCOMING) */}

        {/* PRODUCT-WISE COLLECTION: checkbox selection is the admin's acceptance */}
{view === "requests" && requestDisplayMode === "products" && (
  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 16, overflow: "hidden" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
      <div>
        <div style={{ fontSize: 23, fontWeight: 850, color: "#101828" }}>Product-wise indent collection</div>
        <div style={{ color: "#667085", fontSize: 13, marginTop: 5 }}>All unconverted requests from every branch and date appear here. Select a product to accept it across its requesting godowns.</div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={fetchIndentRequests} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 16px", border: "1px solid #d0d5dd", borderRadius: 11, background: "#fff", color: "#344054", fontWeight: 750, cursor: "pointer" }}>
          <RefreshCw size={16}/> Refresh requests
        </button>
        <button onClick={() => handleDownloadAllRequestsExcel("products")} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 16px", border: 0, borderRadius: 11, background: "#0f766e", color: "white", fontWeight: 750, cursor: "pointer" }}>
          <FileSpreadsheet size={16}/> Export report
        </button>
      </div>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
      {[
        { label: "Products awaiting selection", value: productWiseRows.length },
        { label: "Branches with requests", value: requestBranchNames.length },
        { label: "Incoming requests", value: indentRequests.length },
        { label: "Selected products", value: Object.values(selectedProductIds).filter(Boolean).length }
      ].map(card => (
        <div key={card.label} style={{ background: "#fff", border: "1px solid #e7eaf0", borderRadius: 14, padding: "15px 17px" }}>
          <div style={{ color: "#667085", fontSize: 12, fontWeight: 650 }}>{card.label}</div>
          <div style={{ fontSize: 26, fontWeight: 850, color: "#101828", marginTop: 7 }}>{card.value}</div>
        </div>
      ))}
    </div>

    <div style={{ flex: 1, minHeight: 0, overflow: "auto", background: "#fff", border: "1px solid #e7eaf0", borderRadius: 16 }}>
     <table
  style={{
    width: "100%",
    minWidth: Math.max(
      850,
      430 +
      requestBranches.length * 150 +
      additionalGodownIds.length * 150
    ),
    borderCollapse: "separate",
    borderSpacing: 0
  }}
>
     
        <thead style={{ position: "sticky", top: 0, zIndex: 2, background: "#f8fafc" }}>
          <tr>
            <th style={{ ...headerStyle, background: "#f8fafc", position: "sticky", left: 0, zIndex: 3 }}>SELECT / PRODUCT</th>
            <th style={{ ...headerStyle, background: "#f8fafc" }}>CATEGORY</th>
            <th
  style={{
    ...headerStyle,
    background: "#f8fafc",
    textAlign: "center",
    minWidth: 190
  }}
>
  <div style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 7
  }}>
    <span>TOTAL AVAILABLE</span>

    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 5
    }}>
      <select
        value={selectedAdditionalGodown}
        onChange={e => setSelectedAdditionalGodown(e.target.value)}
        style={{
          width: 125,
          padding: "7px 5px",
          border: "1px solid #c7d2fe",
          borderRadius: 7,
          fontSize: 10,
          background: "#fff"
        }}
      >
        <option value="">Add godown...</option>

        {availableAdditionalGodowns.map(godown => (
          <option key={godown._id} value={godown._id}>
            {godown.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleAddAdditionalGodown}
        disabled={!selectedAdditionalGodown}
        title="Add additional godown"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 7,
          border: 0,
          borderRadius: 7,
          background: selectedAdditionalGodown ? "#4f46e5" : "#cbd5e1",
          color: "#fff",
          cursor: selectedAdditionalGodown ? "pointer" : "not-allowed"
        }}
      >
        <PlusCircle size={15} />
      </button>
    </div>
  </div>
</th>
            {requestBranches.map(branch => <th key={branch.id} style={{ ...headerStyle, background: "#f8fafc", textAlign: "center", minWidth: 135 }}>{branch.name}<div style={{ fontSize: 9, color: "#98a2b3", marginTop: 4 }}>EDIT QUANTITY</div></th>)}
          {additionalGodownColumnIds.map(godownId => {
  const godown = godowns.find(
    g => String(g._id) === String(godownId)
  );

  return (
    <th
      key={godownId}
      style={{
        ...headerStyle,
        background: "#eef2ff",
        textAlign: "center",
        minWidth: 150
      }}
    >
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6
      }}>
        <span style={{ color: "#4338ca" }}>
          {godown?.name || "Godown"}
        </span>

        <button
          type="button"
          onClick={() => {
            setAdditionalGodownIds(previous =>
              previous.filter(id => String(id) !== String(godownId))
            );

            setAdditionalGodownQty(previous => {
              const updated = { ...previous };

              Object.keys(updated).forEach(key => {
                if (key.endsWith(`:${godownId}`)) {
                  delete updated[key];
                }
              });

              return updated;
            });
          }}
          title="Remove godown column"
          style={{
            border: 0,
            background: "transparent",
            color: "#dc2626",
            cursor: "pointer",
            padding: 2
          }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{
        fontSize: 9,
        color: "#6366f1",
        marginTop: 4
      }}>
        ADMIN ALLOCATION
      </div>
    </th>
  );
})}
          </tr>
        </thead>
        <tbody>
          {productWiseRows.map((product, index) => (
            <tr key={product.id} style={{ background: index % 2 ? "#fcfcfd" : "#fff" }}>
              <td style={{ ...cellStyle, position: "sticky", left: 0, zIndex: 1, background: index % 2 ? "#fcfcfd" : "#fff", minWidth: 205 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={!!selectedProductIds[product.id]} onChange={event => setSelectedProductIds(previous => ({ ...previous, [product.id]: event.target.checked }))} />
                  <span><span style={{ display: "block", color: "#101828", fontWeight: 800 }}>{product.name}</span><span style={{ display: "block", color: "#98a2b3", fontSize: 10, marginTop: 3 }}>Select to accept from all requesting godowns</span></span>
                </label>
              </td>
              <td style={cellStyle}><span style={{ background: "#f2f4f7", color: "#475467", padding: "5px 8px", borderRadius: 7, fontSize: 10, fontWeight: 700 }}>{product.group}</span></td>
              <td style={{ ...cellStyle, textAlign: "right", color: "#4f46e5", fontWeight: 850 }}>{formatQty(product.requestedTotal)} <small>{product.unit}</small></td>
              {requestBranches.map(branch => {
                const branchData = product.branches[branch.id];
                const availableQty = Number(branchData?.requested || 0);
                const key = `${product.id}:${branch.id}`;
                return (
                  <td key={branch.id} style={{ ...cellStyle, textAlign: "center" }}>
                    {availableQty > 0 ? <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                      <input type="number" min="0" max={availableQty} step="0.001" value={productGodownQty[key] ?? String(availableQty)} onChange={event => setProductGodownQty(previous => ({ ...previous, [key]: event.target.value }))} style={{ width: 88, padding: "7px 5px", border: "1px solid #c7d2fe", borderRadius: 7, textAlign: "center", fontSize: 12, fontWeight: 750, color: "#344054", background: selectedProductIds[product.id] ? "#eef2ff" : "#fff" }} />
                      <span style={{ fontSize: 10, color: "#667085" }}>{product.unit}</span>
                    </div> : <span style={{ color: "#c0c5ce" }}>—</span>}
                    {availableQty > 0 && <div style={{ fontSize: 9, color: "#98a2b3", marginTop: 4 }}>Available: {formatQty(availableQty)}</div>}
                    {/* Admin allocation inside the existing godown column */}
{additionalGodownIds.some(
  id => String(id) === String(branch.id)
) && (
  <div style={{
    marginTop: 9,
    paddingTop: 7,
    borderTop: "1px dashed #c7d2fe"
  }}>
    {availableQty > 0 ? (
      <div style={{
        color: "#059669",
        fontSize: 10,
        fontWeight: 700
      }}>
        Already requested
      </div>
    ) : (
      <>
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 5
        }}>
          <input
            type="number"
            min="0"
            step="0.001"
            value={
              additionalGodownQty[
                `${product.id}:${branch.id}`
              ] ?? ""
            }
            placeholder="0"
            onChange={event => {
              setAdditionalGodownQty(previous => ({
                ...previous,
                [`${product.id}:${branch.id}`]:
                  event.target.value
              }));
            }}
            style={{
              width: 85,
              padding: "7px 5px",
              border: "1px solid #c7d2fe",
              borderRadius: 7,
              textAlign: "center",
              fontSize: 12
            }}
          />

          <span style={{
            fontSize: 10,
            color: "#667085"
          }}>
            {product.unit}
          </span>
        </div>

        <div style={{
          fontSize: 9,
          color: "#6366f1",
          marginTop: 4
        }}>
          Admin allocation
        </div>
      </>
    )}
  </div>
)}
                  </td>
                );
              })}
              {additionalGodownColumnIds.map(godownId => {
  const key = `${product.id}:${godownId}`;
  const value = additionalGodownQty[key] ?? "";

  // Check whether this product already has a request
  // from this godown.
  const alreadyRequested = !!product.branches[godownId];

  return (
    <td
      key={godownId}
      style={{
        ...cellStyle,
        textAlign: "center",
        background: "#fafaff"
      }}
    >
      {alreadyRequested ? (
        <div
          style={{
            color: "#059669",
            fontSize: 11,
            fontWeight: 700
          }}
        >
          Already requested
        </div>
      ) : (
        <>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 5
          }}>
            <input
              type="number"
              min="0"
              step="0.001"
              value={value}
              placeholder="0"
              onChange={event => {
                setAdditionalGodownQty(previous => ({
                  ...previous,
                  [key]: event.target.value
                }));
              }}
              style={{
                width: 85,
                padding: "7px 5px",
                border: "1px solid #c7d2fe",
                borderRadius: 7,
                textAlign: "center",
                fontSize: 12
              }}
            />

            <span style={{
              fontSize: 10,
              color: "#667085"
            }}>
              {product.unit}
            </span>
          </div>

          <div style={{
            fontSize: 9,
            color: "#6366f1",
            marginTop: 4
          }}>
            Admin allocation
          </div>
        </>
      )}
    </td>
  );
})}
             
            </tr>
          ))}
          {productWiseRows.length === 0 && (
  <tr>
    <td
      colSpan={
      3 +
requestBranches.length +
additionalGodownColumnIds.length
      }
      style={{
        padding: 55,
        textAlign: "center",
        color: "#98a2b3"
      }}
    >
      No unconverted product requests available.
    </td>
  </tr>
)}
        </tbody>
      </table>
    </div>

    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 18px", background: "#fff", border: "1px solid #e7eaf0", borderRadius: 14 }}>
      <div style={{ color: "#667085", fontSize: 12 }}><strong style={{ color: "#101828" }}>{Object.values(selectedProductIds).filter(Boolean).length}</strong> product(s) selected. Unselected products will remain in this collection.</div>
      <button onClick={handleConvertToIndentLog} disabled={!Object.values(selectedProductIds).some(Boolean)} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 22px", border: 0, borderRadius: 10, background: Object.values(selectedProductIds).some(Boolean) ? "#4f46e5" : "#c7cbd4", color: "#fff", fontWeight: 800, fontSize: 13, cursor: Object.values(selectedProductIds).some(Boolean) ? "pointer" : "not-allowed" }}>
        <ClipboardList size={17}/> Convert selected products to Indent Log
      </button>
    </div>
  </div>
)}

{/* REQUEST-WISE VIEW IS NOW READ-ONLY; NO ACCEPT / REJECT / APPROVE ACTIONS */}
{view === "requests" && requestDisplayMode === "requests" && (
  <div style={{ flex:  1, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(260px,340px) minmax(0,1fr)", gap: 16, overflow: "hidden" }}>
    <div style={{ background: "#fff", border: "1px solid #e7eaf0", borderRadius: 16, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
      <div style={{ padding: "18px 18px 14px", borderBottom: "1px solid #eaecf0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><div style={{ fontWeight: 850, color: "#101828", fontSize: 15 }}>Incoming branch requests</div><span style={{ background: "#eef2ff", color: "#4f46e5", borderRadius: 20, padding: "4px 9px", fontSize: 11, fontWeight: 800 }}>{filteredRequests.length}</span></div>
        <div style={{ display: "flex", gap: 7, marginTop: 13 }}>
          <input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} style={{ width: "50%", minWidth: 0, padding: "8px 7px", border: "1px solid #dfe3eb", borderRadius: 8, fontSize: 11 }} />
          <input type="date" value={toDate} onChange={event => setToDate(event.target.value)} style={{ width: "50%", minWidth: 0, padding: "8px 7px", border: "1px solid #dfe3eb", borderRadius: 8, fontSize: 11 }} />
        </div>
        <button onClick={() => handleDownloadAllRequestsExcel("requests")} style={{ width: "100%", marginTop: 10, display: "flex", justifyContent: "center", alignItems: "center", gap: 7, padding: "9px", border: "1px solid #d0d5dd", borderRadius: 9, background: "#fff", color: "#344054", fontWeight: 750, cursor: "pointer", fontSize: 12 }}><FileSpreadsheet size={15}/> Export all requests</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
        {filteredRequests.map(request => {
          const active = editingRequest?._id === request._id;
          return <button key={request._id} onClick={() => setEditingRequest(JSON.parse(JSON.stringify(request)))} style={{ width: "100%", textAlign: "left", padding: 14, marginBottom: 8, borderRadius: 12, border: active ? "1px solid #a5b4fc" : "1px solid #eaecf0", background: active ? "#f5f7ff" : "#fff", cursor: "pointer" }}>
            <div style={{ fontWeight: 800, color: "#101828", fontSize: 13 }}>{request.godownId?.name || "Main Godown"}</div>
            <div style={{ color: "#667085", fontSize: 11, marginTop: 7 }}>{request.userId?.name || "Unknown user"} · {request.items?.length || 0} products</div>
            <div style={{ color: "#98a2b3", fontSize: 10, marginTop: 9 }}>{new Date(request.createdAt).toLocaleString()}</div>
          </button>;
        })}
        {filteredRequests.length === 0 && <div style={{ textAlign: "center", padding: 35, color: "#98a2b3", fontSize: 12 }}>No requests found.</div>}
      </div>
    </div>
    <div style={{ background: "#fff", border: "1px solid #e7eaf0", borderRadius: 16, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {editingRequest ? <>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #eaecf0" }}>
          <div style={{ color: "#667085", fontSize: 10, fontWeight: 850, letterSpacing: 1 }}>REQUEST DETAILS</div>
          <div style={{ color: "#101828", fontSize: 19, fontWeight: 850, marginTop: 5 }}>{editingRequest.godownId?.name || "Main Godown"}</div>
          <div style={{ color: "#667085", fontSize: 11, marginTop: 4 }}>{editingRequest.userId?.name || "Unknown user"} · {new Date(editingRequest.createdAt).toLocaleString()}</div>
          <div style={{ color: "#667085", fontSize: 11, marginTop: 8 }}>This page is for viewing requests only. Product selection and acceptance happen in Product-wise Collection.</div>
        </div>
        <div style={{ flex: 1, overflow: "auto", padding: "12px 24px" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 460 }}>
            <thead><tr>{["PRODUCT", "CATEGORY", "REQUESTED QTY", "CONVERTED + CLOSED", "REMAINING"].map(label => <th key={label} style={{ padding: 12, textAlign: "left", color: "#667085", fontSize: 9, background: "#f8fafc", borderBottom: "1px solid #eaecf0" }}>{label}</th>)}</tr></thead>
            <tbody>{(editingRequest.items || []).map((item, index) => {
              const remaining = Math.max(
  0,
  Number(item.qtyBaseUnit || 0) -
  Number(item.convertedQty || 0) -
  Number(item.closedQty || 0)
);
              return <tr key={`${item.stockItemId?._id || item.stockItemId}-${index}`}>
                <td style={cellStyle}>{getItemName(item)}</td>
                <td style={cellStyle}>{getGroupName(item)}</td>
                <td style={cellStyle}>{formatQty(item.qtyBaseUnit)} {getUnitSymbol(item)}</td>
               <td style={cellStyle}>
  {formatQty(
    Number(item.convertedQty || 0) +
    Number(item.closedQty || 0)
  )} {getUnitSymbol(item)}
</td>
                <td style={{ ...cellStyle, color: remaining > 0 ? "#4f46e5" : "#039855", fontWeight: 800 }}>{formatQty(remaining)} {getUnitSymbol(item)}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <div style={{ padding: "14px 24px", background: "#f9fafb", borderTop: "1px solid #eaecf0", display: "flex", justifyContent: "flex-end" }}>
          <button onClick={() => setEditingRequest(null)} style={{ border: "1px solid #d0d5dd", background: "#fff", color: "#475467", padding: "10px 15px", borderRadius: 9, fontWeight: 750, cursor: "pointer" }}>Close</button>
        </div>
      </> : <div style={{ flex: 1, display: "grid", placeItems: "center", padding: 30, textAlign: "center", color: "#98a2b3" }}>Select a branch request to view its products.</div>}
    </div>
  </div>
)}

        {/* VIEW: CREATE NEW (MANUAL) */}
        {view === "create" && (
          <div style={{ flex: 1, background: '#fff', borderRadius: '24px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '32px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>Create Requisition</h2>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <span onClick={() => setTab("stock-items")} style={{ cursor: 'pointer', fontSize: '12px', fontWeight: '700', color: tab === 'stock-items' ? '#6366f1' : '#64748b' }}>Stock Items</span>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', fontWeight: '900', color: '#6366f1' }}>ESTIMATED TOTAL</div>
                <div style={{ fontSize: '24px', fontWeight: '900' }}>₹{Object.values(selectedItems).reduce((sum, i) => {
  const qty = Object.values(i.godownQuantities || {}).reduce(
    (total, value) => total + Number(value || 0),
    0
  );

  return i.checked
    ? sum + qty * Number(i.price || 0)
    : sum;
}, 0).toLocaleString()}</div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 10 }}>
                  <tr style={{ textAlign: 'left', borderBottom: '2px solid #f1f5f9' }}>
                    <th style={{ padding: '20px 32px', width: '50px' }}>
                        <input type="checkbox" onChange={(e) => {
                           const isChecked = e.target.checked;
                           const newSelection = { ...selectedItems };
                           filteredStock.forEach(item => {
                             newSelection[item._id] = { ...(newSelection[item._id] || { qty: 0, price: 0 }), checked: isChecked };
                           });
                           setSelectedItems(newSelection);
                        }} style={{ width: '18px', height: '18px' }} />
                    </th>
                    <th style={{ padding: '20px 0', fontSize: '11px', fontWeight: '900', color: '#94a3b8' }}>NAME</th>
                    <th style={{ padding: '20px 0', fontSize: '11px', fontWeight: '900', color: '#94a3b8' }}>STOCK GROUP</th>
                    {orderedGodowns.map(godown => (
  <th key={godown._id} style={{
    padding: '20px 12px',
    fontSize: '11px',
    fontWeight: '900',
    color: '#64748b',
    textAlign: 'center',
    whiteSpace: 'nowrap'
  }}>
    {godown.name}
  </th>
))}
<th style={{
  padding: '20px 12px',
  fontSize: '11px',
  fontWeight: '900',
  color: '#64748b',
  textAlign: 'center',
  whiteSpace: 'nowrap'
}}>
  TOTAL QTY
</th>
                    <th style={{ padding: '20px 0', fontSize: '11px', color: '#94a3b8', width: '100px' }}>PRICE</th>
                    <th style={{ padding: '20px 32px', fontSize: '11px', fontWeight: '900', color: '#94a3b8', textAlign: 'right' }}>ITEM TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStock.map((row) => {
                    const state = selectedItems[row._id] || {
  checked: false,
  price: 0,
  godownQuantities: {}
};

const totalQty = orderedGodowns.reduce(
  (sum, godown) =>
    sum + Number(
      state.godownQuantities?.[godown._id] || 0
    ),
  0
);

const itemTotal = totalQty * Number(state.price || 0);
                    // const itemTotal = Number(state.qty || 0) * Number(state.price || 0);
                    const headerStyle = {
  padding: "16px",
  textAlign: "left",
  fontSize: "11px",
  fontWeight: "800",
  color: "#64748b",
  borderBottom: "1px solid #e2e8f0",
  whiteSpace: "nowrap"
};

const cellStyle = {
  padding: "16px",
  fontSize: "12px",
  borderBottom: "1px solid #f1f5f9",
  whiteSpace: "nowrap"
};
                    return (
                      <tr key={row._id} style={{ borderBottom: '1px solid #f8fafc', background: state.checked ? '#fcfdff' : 'transparent' }}>
                        <td style={{ padding: '16px 32px' }}>
                          <input type="checkbox" checked={state.checked} onChange={(e) => setSelectedItems(prev => ({ ...prev, [row._id]: { ...state, checked: e.target.checked } }))} style={{ width: '18px', height: '18px' }} />
                        </td>
                        <td style={{ padding: '16px 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ fontWeight: '700', color: '#1e293b' }}>{row.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: '16px 0' }}>
                          <span style={{ background: '#eff6ff', color: '#3b82f6', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                            {row.stockGroupId?.name || 'Unassigned'}
                          </span>
                        </td>
                        {orderedGodowns.map(godown => (
  <td key={godown._id} style={{ padding: '16px 12px', textAlign: 'center' }}>
    <input
      type="number"
      step="0.001"
      min="0"
      disabled={!state.checked}
      value={state.godownQuantities?.[godown._id] ?? ""}
      placeholder="0"
      onChange={(e) => {
        const value = e.target.value;

        if (!/^\d*\.?\d{0,3}$/.test(value) && value !== "") {
          return;
        }

        setSelectedItems(prev => ({
          ...prev,
          [row._id]: {
            ...state,
            godownQuantities: {
              ...state.godownQuantities,
              [godown._id]: value
            }
          }
        }));
      }}
      style={{
        width: '75px',
        padding: '6px',
        borderRadius: '6px',
        border: '1px solid #e2e8f0',
        textAlign: 'center'
      }}
    />
  </td>
))}
<td style={{
  padding: '16px 12px',
  textAlign: 'center',
  fontWeight: '800'
}}>
  {formatQty(totalQty)}
  <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '4px' }}>
    {row.unitId?.symbol}
  </span>
</td>
                        <td style={{ padding: '16px 0' }}>
                            <input type="number" disabled={!state.checked} value={state.price} placeholder="₹" onChange={(e) => setSelectedItems(prev => ({ ...prev, [row._id]: { ...state, price: e.target.value } }))} style={{ width: '80px', padding: '6px', borderRadius: '6px', border: '1px solid #e2e8f0' }} />
                        </td>
                        <td style={{ padding: '16px 32px', textAlign: 'right', fontWeight: '800', color: state.checked ? '#6366f1' : '#94a3b8' }}>
                          ₹{itemTotal.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '24px 32px', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={submitIndent} style={{ background: '#6366f1', color: '#fff', border: 'none', padding: '14px 32px', borderRadius: '12px', fontWeight: '800', fontSize: '14px', cursor: 'pointer' }}>
                Submit Requisition
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

















