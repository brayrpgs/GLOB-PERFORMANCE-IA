import express from 'express';
import { handleMcpRequest } from './mcp/handlers/projectHandler';
import { cors } from './middlewares/CorsValidation';
import { OllamaService } from './services/Ollama';

const app = express();
const ollamaService = new OllamaService();

// Setup
app.use(express.json());
app.use(cors);

// Health check endpoint
app.get('/health', async (_req, res) => {
	try {
		const health = await ollamaService.healthCheck();
		return res.status(200).json(health);
	} catch (error) {
		console.error('Health check failed:', error);

		return res.status(503).json({
			error: 'Service unavailable',
			message: error instanceof Error ? error.message : 'Unknown error',
		});
	}
});

// Main endpoint: analyze project by id through MCP implementation
app.get('/analyze/:projectId', async (req, res) => {
	const projectId = Number(req.params.projectId);

	// Sanity check
	if (!Number.isInteger(projectId)) {
		return res.status(400).json({ error: 'Invalid project ID' });
	}

	try {
		const response = await handleMcpRequest({
			method: 'tools/call',
			params: {
				arguments: {
					name: 'analyze_project',
					arguments: { project_id: projectId },
				},
			},
		});

		const status = response.statusCode || (response.success ? 200 : 500);

		// Early return because there was an error on MCP
		if (!response.success) {
			return res.status(status).json({
				error: response.error || 'Unknown MCP error',
			});
		}

		try {
			const result = JSON.parse(response.content?.[0]?.text ?? '{}');
			return res.status(status).json(result);
		} catch {
			return res.status(500).json({ error: 'Invalid response format from MCP' });
		}
	} catch (error) {
		console.error('Analysis error:', error);

		return res.status(500).json({
			error: 'Failed to analyze project',
			message: error instanceof Error ? error.message : 'Unknown error',
		});
	}
});

export default app;
