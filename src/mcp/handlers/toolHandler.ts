import { McpResponse } from '../types';
import { ProjectRepository } from '../repository/ProjectRepository';
import { OllamaService } from '../../services/Ollama';

const ollamaService = new OllamaService();

// Handler that directly gets project data from database and calls AI service to analyze it
export async function handleAnalyzeProject(args: any): Promise<McpResponse> {
    const { project_id } = args;

    if (!project_id || typeof project_id !== 'number') {
        throw new Error('Valid project_id is required');
    }

    try {
        // Step 1: Fetch project data
        const projectData = await ProjectRepository.GET_PROJECT_DATA(project_id);

        if (!projectData) {
            throw new Error(`Project with ID ${project_id} not found`);
        }

        // Step 2: Analyze with AI
        const analysis = await ollamaService.analyzeProject(projectData);

        // Step 3: Response
        const result = {
            project_id,
            project_name: projectData.project.name,
            project_status: projectData.project.status,
            project_progress: projectData.project.progress,
            team_size: projectData.users?.length || 0,
            total_issues: projectData.issues?.length || 0,
            analysis,
            timestamp: new Date().toISOString(),
        };

        return {
            content: [{
                type: 'text',
                text: JSON.stringify(result, null, 2)
            }]
        };

    } catch (error) {
        console.error('Analysis error:', error);
        throw new Error(`Failed to analyze project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}

// Handler just to get the project data. This isn't used on the actual App flow, but it's nice to have it individually just in case
export async function handleGetProjectData(args: any): Promise<McpResponse> {
    const { project_id } = args;

    // Throw error if no project id was provided
    if (!project_id || typeof project_id !== 'number') {
        throw new Error('Valid project_id is required');
    }

    try {
        const projectData = await ProjectRepository.GET_PROJECT_DATA(project_id);

        if (!projectData) {
            throw new Error(`Project with ID ${project_id} not found`);
        }

        return {
            content: [{
                type: 'text',
                text: JSON.stringify(projectData, null, 2)
            }]
        };

    } catch (error) {
        console.error('Data fetch error:', error);
        throw new Error(`Failed to fetch project data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
}