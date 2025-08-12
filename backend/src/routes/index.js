const { Router } = require("express");
const routesRouter = require("./routes");
const preferencesRouter = require("./preferences");
const tripRoutes = require("./tripRoutes");

const router = Router();

// Health check endpoint
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running",
    timestamp: new Date().toISOString(),
  });
});

// Mount route endpoints
router.use("/routes", routesRouter);
router.use("/preferences", preferencesRouter);
router.use("/trips", tripRoutes);

module.exports = router;
