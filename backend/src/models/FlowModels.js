


import mongoose from "mongoose";

// --- SHARED SCHEMAS ---

const godownAllocationSchema = new mongoose.Schema(
  {
    godownId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Godown",
      required: true
    },

    approvedQty: {
      type: Number,
      default: 0,
      min: 0
    },

    source: {
      type: String,
      enum: ["user-request", "admin-created"],
      default: "admin-created"
    },

    requestAllocations: [
      {
        requestId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "IndentRequest"
        },
        qty: {
          type: Number,
          default: 0,
          min: 0
        },
        receivedQty: {
          type: Number,
          default: 0,
          min: 0
        }
      }
    ],

    adminConfirmedQty: {
      type: Number,
      default: 0,
      min: 0
    },

    adminConfirmedAt: {
      type: Date,
      default: null
    },

    adminConfirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    receivedQty: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { _id: false }
);

// --- SHARED LINE ITEM SCHEMA ---
// Keep this for PurchaseOrder and existing procurement functionality.

const lineItemSchema = new mongoose.Schema(
  {
    stockItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockItem",
      required: true
    },
    supplierId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Supplier",
  default: null
},
    orderedQty: {
      type: Number,
      default: 0
    },
    receivedQty: {
      type: Number,
      default: 0
    },
 godownQuantities: {
  type: [godownAllocationSchema],
  default: []
},
    qtyBaseUnit: {
      type: Number,
      default: 0
    },
    unitPrice: {
      type: Number,
      default: 0
    },
    amount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    }
  },
  { _id: false }
);


// --- NEW CONSOLIDATED INDENT ITEM SCHEMA ---

const indentItemSchema = new mongoose.Schema(
  {
    stockItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockItem",
      required: true
    },

    // Approved quantity for each godown
   godownQuantities: {
  type: [godownAllocationSchema],
  default: []
},

    // Total approved quantity across all godowns
    orderedQty: {
      type: Number,
      default: 0
    },

    unitPrice: {
      type: Number,
      default: 0
    },

    amount: {
      type: Number,
      default: 0
    },

    receivedQty: {
      type: Number,
      default: 0
    }
  },
  { _id: false }
);


// --- CONSOLIDATED INDENT LOG SCHEMA ---

const indentSchema = new mongoose.Schema(
  {
    indentNo: {
      type: String,
      required: true,
      unique: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Original approved requests used to create this log
    sourceRequestIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "IndentRequest"
      }
    ],

    items: [indentItemSchema],

    totalAmount: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ["pending", "purchased", "stock_received"],
      default: "pending"
    }
  },
  { timestamps: true }
);


const purchaseOrderSchema = new mongoose.Schema(
  {
    indentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Indent",
      required: true
    },
    // PO number identifies the order; vendor bill numbers are stored per generated bill.
    poNumber: {
      type: String,
      trim: true,
      default: ""
    },
    // Legacy field retained for existing records and compatibility.
    invoiceNumber: {
      type: String,
      trim: true,
      default: ""
    },

    // Each bill can contain all or a subset of this PO's stock items.
    // Items may be billed only once per PO.
    generatedBills: {
      type: [{
        billNumber: { type: String, required: true, trim: true },
        generatedAt: { type: Date, default: Date.now },
        items: [{
          stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem", required: true },
          supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", default: null },
          orderedQty: { type: Number, default: 0 },
          unitPrice: { type: Number, default: 0 },
          amount: { type: Number, default: 0 }
        }]
      }],
      default: []
    },

    items: [lineItemSchema],

    totalAmount: {
      type: Number,
      default: 0
    },

    receivedAt: {
      type: Date,
      default: Date.now
    },
    supplierId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Supplier",
  default: null
},

    // "received" means all allocated godowns have submitted
    // their physical received quantities.
    // Keep "distributed" for older purchase orders.
    status: {
      type: String,
      enum: ["pending", "distributed", "received"],
      default: "pending"
    }
  },
  { timestamps: true }
);

// Only one Purchase Order is allowed per Indent
purchaseOrderSchema.index(
  { indentId: 1 },
  { unique: true }
);
const distributionSchema = new mongoose.Schema(
  {
    // Made optional to support redistribution of leftovers without a parent PO
    purchaseOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", default: null },
    // CRITICAL FIX: Tracks which distribution the leftovers came from
    leftoverSourceId: { type: mongoose.Schema.Types.ObjectId, ref: "Distribution", default: null },
    allocations: [
      { 
        stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem" }, 
        godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown" }, 
        qtyBaseUnit: Number ,
        unitPrice: Number, // Add this
    amount: Number
      }
    ],
    leftovers: [
      { 
        stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem" }, 
        qtyBaseUnit: Number 
      }
    ]
  },
  { timestamps: true }
);

// --- INVENTORY & STOCK MODELS ---

const godownStockSchema = new mongoose.Schema(
  {
    godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown", required: true },
    stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem", required: true },
    qtyBaseUnit: { type: Number, default: 0 },
    thresholdBaseUnit: { type: Number, default: 0 }
  },
  { timestamps: true }
);
// Ensures an item can only have one entry per godown
godownStockSchema.index({ godownId: 1, stockItemId: 1 }, { unique: true });

const consumptionSchema = new mongoose.Schema(
  {
    godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    items: [
      { 
        stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem" }, 
        qtyBaseUnit: Number, 
        unitDisplay: String, 
        amountAtIssue: Number 
      }
    ]
  },
  { timestamps: true }
);

const requestSchema = new mongoose.Schema(
  {
    godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    requestType: {
  type: String,
  enum: ["stock_request", "daily_usage"],
  default: "stock_request"
},
    targetDate: { type: String, required: true },
    reason: { type: String, required: true },
    items: [
      { 
        stockItemId: { type: mongoose.Schema.Types.ObjectId, ref: "StockItem" }, 
        qtyBaseUnit: Number 
      }
    ],
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    adminDecision: { type: String, default: "" }
  },
  { timestamps: true }
);
const transferSchema = new mongoose.Schema(
{
  fromGodownId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Godown",
    required: true
  },

  toGodownId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Godown",
    required: true
  },

  items: [
    {
      stockItemId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "StockItem"
      },
      qtyBaseUnit: Number
    }
  ],

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  status: {
    type: String,
    enum: ["pending", "accepted", "rejected"],
    default: "pending"
  },

  acceptedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },

  acceptedAt: Date,

  rejectedAt: Date

},
{
  timestamps: true
});






const indentRequestSchema = new mongoose.Schema({
  godownId: { type: mongoose.Schema.Types.ObjectId, ref: "Godown", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
items: [
  {
    stockItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockItem",
      required: true
    },

    qtyBaseUnit: { type: Number, required: true }, // Original quantity requested by the godown
    // convertedQty: { type: Number, default: 0, min: 0 }, // Quantity already moved into an indent log
    convertedQty: {
  type: Number,
  default: 0,
  min: 0
},

// Quantity intentionally excluded by admin during final conversion
closedQty: {
  type: Number,
  default: 0,
  min: 0
},
    approvedQty: { type: Number, default: 0 }, // Legacy field retained for existing records
    receivedQty: { type: Number, default: 0 }, // Actual quantity received
    status: {
  type: String,
  enum: [
    "pending",
    "approved",
    "rejected",
    "partially_converted",
    "converted",
    "partially_received",
    "received"
  ],
  default: "pending"
},
  }
],
status: {
  type: String,
  enum: [
    "pending",
    "confirmed",
    "approved",
    "rejected",
    "partially_converted",
    "converted",
    "partially_received",
    "received"
  ],
  default: "pending"
},
// status: {
//   type: String,
//   enum: ["pending", "confirmed", "partially_received", "received"],
//   default: "pending"
// },
  confirmedAt: Date,
  confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }

}, { timestamps: true });





const godownReceiptSchema = new mongoose.Schema(
  {
    indentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Indent",
      required: true
    },

    purchaseOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseOrder",
      required: true
    },

    godownId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Godown",
      required: true
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    items: [
      {
        stockItemId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "StockItem",
          required: true
        },

        adminConfirmedQty: {
          type: Number,
          required: true,
          min: 0
        },

        physicalReceivedQty: {
          type: Number,
          required: true,
          min: 0
        },

        differenceQty: {
          type: Number,
          default: 0
        }
      }
    ],

    // Submitted receipts are final and locked
    status: {
      type: String,
      enum: ["submitted"],
      default: "submitted"
    },

    remarks: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

// One final physical receipt per Purchase Order per Godown.
// Prevents duplicate submissions.
godownReceiptSchema.index(
  { purchaseOrderId: 1, godownId: 1 },
  { unique: true }
);

const notificationSchema = new mongoose.Schema(
{
  type: {
    type: String,
    required: true
  },

  severity: {
    type: String,
    enum: ["info", "warning", "critical"],
    default: "info"
  },

  payload: {
    type: Object,
    default: {}
  },

  readBy: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  ]

},
{
  timestamps: true
});

export const IndentRequest = mongoose.model("IndentRequest", indentRequestSchema);



export const Indent = mongoose.model("Indent", indentSchema);
export const PurchaseOrder = mongoose.model("PurchaseOrder", purchaseOrderSchema);
export const GodownStock = mongoose.model("GodownStock", godownStockSchema);
export const Distribution = mongoose.model("Distribution", distributionSchema);
export const Consumption = mongoose.model("Consumption", consumptionSchema);
export const Request = mongoose.model("Request", requestSchema);
export const Transfer = mongoose.model("Transfer", transferSchema);
export const Notification = mongoose.model("Notification", notificationSchema);


export const GodownReceipt = mongoose.model(
  "GodownReceipt",
  godownReceiptSchema
);


const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contactPerson: { type: String, default: "" },
  mobile: { type: String, default: "" },
  email: { type: String, default: "" },
  address: { type: String, default: "" },
  gstNumber: { type: String, default: "" },
  openingBalance: { type: Number, default: 0 },
  notes: { type: String, default: "" },
  active: { type: Boolean, default: true }
}, { timestamps: true });

export const Supplier =
  mongoose.models.Supplier ||
  mongoose.model("Supplier", supplierSchema);

const supplierPaymentSchema = new mongoose.Schema({
  supplierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Supplier",
    required: true
  },
  purchaseOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PurchaseOrder",
    default: null
  },
  amount: { type: Number, required: true, min: 0.01 },
  paidAt: { type: Date, default: Date.now },
  method: {
    type: String,
    enum: ["Cash", "UPI", "Bank Transfer", "Cheque", "Other"],
    default: "UPI"
  },
  reference: { type: String, default: "" },
  notes: { type: String, default: "" }
}, { timestamps: true });

export const SupplierPayment =
  mongoose.models.SupplierPayment ||
  mongoose.model("SupplierPayment", supplierPaymentSchema);



