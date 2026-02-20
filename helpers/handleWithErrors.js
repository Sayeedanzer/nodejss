import logger from "./logger.js";
export const handleServerError = (res, err, req = null) => {
//   const endpoint = req ? `${req.method} ${req.originalUrl}` : 'Unknown endpoint';
  logger.warn(`${err?.message}`);


  // Handle MySQL foreign key constraint error
  if (err.code === "ER_ROW_IS_REFERENCED_2" || err.errno === 1451) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete this record because it is linked to other data.",
    });
  }

  // Handle duplicate entry (optional)
  if (err.code === "ER_DUP_ENTRY" || err.errno === 1062) {
    return res.status(400).json({
      success: false,
      message: "Duplicate entry. This record already exists.",
    });
  }
  
  return res.status(500).json({
    success: false,
    message: `Internal Server Error  error: ${err?.message}`,
    error: err?.message,
  });
};

