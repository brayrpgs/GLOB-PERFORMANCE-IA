import { McpTool } from '../types';

export const analyzeProjectTool: McpTool = {
    name: 'analyze_project',
    description: 'Analyzes a software project by its ID. This tool fetches all project data from the database and provides AI-powered insights about progress, team performance, and recommendations in a single call.',
    inputSchema: {
        type: 'object',
        properties: {
            project_id: {
                type: 'number',
                description: 'The unique identifier of the project to analyze',
            },
        },
        required: ['project_id'],
    },
};