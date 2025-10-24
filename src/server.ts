import app from "./app";
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PERFORMANCE_MCP_PORT || 4000;
app.listen(PORT, () => {
  console.log(`MCP Server running on port ${PORT}`);
});