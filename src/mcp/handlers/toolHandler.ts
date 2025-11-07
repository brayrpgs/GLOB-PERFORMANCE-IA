import { McpResponse } from '../types';
import { ProjectRepository } from '../repository/ProjectRepository';
import { OllamaService } from '../../services/Ollama';
import { ProjectData } from 'schemas/projectData';
import { isDateExpired } from '../utils/date';

const cachedProjectResults = new Map<number, ProjectData>();
const ollamaService = new OllamaService();

/**
 * Helper function that handles project cache logic.
 * - If project data is cached and not expired, returns it.
 * - If cached data is expired or missing, fetches fresh data from DB.
 * - Updates the cache when new data is fetched.
 */
async function getOrFetchProjectData(project_id: number): Promise<ProjectData | null> {
    // Step 1: Try to get cached project data
    const cachedProjectData = cachedProjectResults.get(project_id);
    let mustRefetch = false;

    if (cachedProjectData) {
        // If there was a project data stored on cache, validate how old it is
        if (isDateExpired(cachedProjectData.lastTimeFetched)) {
            mustRefetch = true;
        } else {
            // Cache is still valid
            return cachedProjectData;
        }
    } else {
        mustRefetch = true;
    }

    // Step 2: Fetch from DB if necessary
    if (mustRefetch) {
        const freshProjectData = await ProjectRepository.GET_PROJECT_DATA(project_id);

        if (freshProjectData) {
            freshProjectData.lastTimeFetched = new Date();
            cachedProjectResults.set(project_id, freshProjectData);
            return freshProjectData;
        }
    }

    return null;
}

// Handler that directly gets project data from database and calls AI service to analyze it
export async function handleAnalyzeProject(args: any): Promise<McpResponse> {
    const { project_id } = args;

    if (!project_id || typeof project_id !== 'number') {
        return {
            success: false,
            statusCode: 400,
            error: 'Valid project_id is required',
        };
    }

    try {
        // Step 1: Resolve project data (cached or fresh)
        const resolvedProjectData = await getOrFetchProjectData(project_id);

        // Better null check
        if (!resolvedProjectData) {
            return {
                success: false,
                statusCode: 404,
                error: 'Project not found',
            };
        }

        // Additional safety check for the project property
        if (!resolvedProjectData.project) {
            return {
                success: false,
                statusCode: 404,
                error: 'Invalid project data structure',
            };
        }

        // Step 2: Analyze with AI
        const analysis = await ollamaService.analyzeProject(resolvedProjectData);

        // Step 3: Response
        const result = {
            project_id,
            project_name: resolvedProjectData.project.name,
            project_status: resolvedProjectData.project.status,
            project_progress: resolvedProjectData.project.progress,
            team_size: resolvedProjectData.users?.length || 0,
            total_issues: resolvedProjectData.issues?.length || 0,
            analysis,
            timestamp: new Date().toISOString(),
        };

        return {
            success: true,
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(result, null, 2),
                },
            ],
        };
    } catch (error) {
        return {
            success: false,
            statusCode: 500,
            error: `${error instanceof Error ? error.message : 'Unknown error'}`,
        };
    }
}

// Handler to dynamically send user questions to OllamaService on Project's context
export async function handleUserQuery(args: any): Promise<McpResponse> {
    const { project_id, user_query, onPartialResponse } = args;

    if (!project_id || typeof project_id !== 'number' || !user_query) {
        return {
            success: false,
            statusCode: 400,
            error: 'Valid project_id and query is required',
        };
    }

    try {
        // Step 1: Ensure project data is available (cached or fresh)
        const projectData = await getOrFetchProjectData(project_id);

        if (!projectData) {
            return {
                success: false,
                statusCode: 404,
                error: 'Project not found',
            };
        }

        // Step 2: Resolve query with AI
        const result = await ollamaService.queryOllama(
            user_query, 
            projectData, 
            onPartialResponse  
        );

        return {
            success: true,
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(result, null, 2),
                },
            ],
        };
    } catch (error) {
        return {
            success: false,
            statusCode: 500,
            error: `${error instanceof Error ? error.message : 'Unknown error'}`,
        };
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
            success: true,
            content: [{
                type: 'text',
                text: JSON.stringify(projectData, null, 2)
            }]
        };

    } catch (error) {
        return {
            success: false,
            statusCode: 500,
            error: `${error instanceof Error ? error.message : 'Unknown error'}`
        }
    }
}