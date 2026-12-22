// // import express from "express";
// // import { authorize } from "../middleware/auth.js";
// // import {
// //   getProducts,
// //   getProductLedger,
// //   exportProductLedgerExcel
// // } from "../controllers/productLedgerController.js";

// // export const productLedgerRoutes = express.Router();

// // /**
// //  * Get all products
// //  * GET /api/product-ledger/products
// //  */
// // productLedgerRoutes.get(
// //   "/products",
// //   authorize(["admin"]),
// //   getProducts
// // );

// // /**
// //  * Get ledger of a single product
// //  * GET /api/product-ledger/:productId
// //  *
// //  * Optional Query Params:
// //  * startDate=2026-07-01
// //  * endDate=2026-07-31
// //  */
// // productLedgerRoutes.get(
// //   "/:productId",
// //   authorize(["admin"]),
// //   getProductLedger
// // );

// // /**
// //  * Export Ledger to Excel
// //  * GET /api/product-ledger/:productId/export/excel
// //  */
// // productLedgerRoutes.get(
// //   "/:productId/export/excel",
// //   authorize(["admin"]),
// //   exportProductLedgerExcel
// // );



// // 29-07-2026



// import express from "express";

// import { authorize } from "../middleware/auth.js";

// import {
//   getLedgerGodowns,
//   getProducts,
//   getProductLedger,
//   exportProductLedgerExcel
// } from "../controllers/productLedgerController.js";


// export const productLedgerRoutes =
//   express.Router();


// // ======================================================
// // GODOWNS
// // ======================================================

// productLedgerRoutes.get(
//   "/godowns",
//   authorize(["admin"]),
//   getLedgerGodowns
// );


// // ======================================================
// // PRODUCTS FOR SELECTED GODOWN
// // ======================================================

// productLedgerRoutes.get(
//   "/products",
//   authorize(["admin"]),
//   getProducts
// );


// // ======================================================
// // PRODUCT LEDGER
// // ======================================================

// productLedgerRoutes.get(
//   "/:productId",
//   authorize(["admin"]),
//   getProductLedger
// );


// // ======================================================
// // EXPORT
// // ======================================================

// productLedgerRoutes.get(
//   "/:productId/export/excel",
//   authorize(["admin"]),
//   exportProductLedgerExcel
// );




// 29-07-2026




// import express from "express";

// import { authorize } from "../middleware/auth.js";

// import {
//   getLedgerGodowns,
//   getProducts,
//   getProductLedger,
//   exportProductLedgerExcel
// } from "../controllers/productLedgerController.js";


// export const productLedgerRoutes =
//   express.Router();


// // ======================================================
// // GODOWNS
// // ======================================================

// productLedgerRoutes.get(
//   "/godowns",
//   authorize(["admin"]),
//   getLedgerGodowns
// );


// // ======================================================
// // PRODUCTS
// // ======================================================

// productLedgerRoutes.get(
//   "/products",
//   authorize(["admin"]),
//   getProducts
// );


// // ======================================================
// // EXPORT
// // IMPORTANT: KEEP THIS BEFORE /:productId
// // ======================================================

// productLedgerRoutes.get(
//   "/:productId/export/excel",
//   authorize(["admin"]),
//   exportProductLedgerExcel
// );


// // ======================================================
// // PRODUCT LEDGER
// // ======================================================

// productLedgerRoutes.get(
//   "/:productId",
//   authorize(["admin"]),
//   getProductLedger
// );




// 30-07-2026





import express from "express";

import { authorize } from "../middleware/auth.js";

import {
  getLedgerGodowns,
  getProducts,
  getProductLedger,
  exportProductLedgerExcel,
  getMyGodownProducts,
getMyGodownProductLedger
} from "../controllers/productLedgerController.js";



const userOnly = authorize(["user"]);
export const productLedgerRoutes =
  express.Router();


// ======================================================
// GODOWNS
// ======================================================

productLedgerRoutes.get(
  "/godowns",
  authorize(["admin"]),
  getLedgerGodowns
);


// ======================================================
// PRODUCTS
// ======================================================

productLedgerRoutes.get(
  "/products",
  authorize(["admin"]),
  getProducts
);


// ======================================================
// EXPORT
// IMPORTANT: KEEP THIS BEFORE /:productId
// ======================================================

productLedgerRoutes.get(
  "/:productId/export/excel",
  authorize(["admin"]),
  exportProductLedgerExcel
);


// ======================================================
// PRODUCT LEDGER
// ======================================================

productLedgerRoutes.get(
  "/:productId",
  authorize(["admin"]),
  getProductLedger
);



// =====================================================
// CLIENT PRODUCT LEDGER
// =====================================================

productLedgerRoutes.get(
  "/my/products",
  userOnly,
  getMyGodownProducts
);

productLedgerRoutes.get(
  "/my/:productId",
  userOnly,
  getMyGodownProductLedger
);