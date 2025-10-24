import pool from "../../config/DatabaseConfig";

export class ProjectRepository {
    // Get all project data
    static GET_PROJECT_DATA = async (projectId: number) => {
        const result = await pool.query(
            'SELECT public.FN_GET_ALL_PROJECT_DATA($1) as data',
            [projectId]
        );
        const data = result.rows[0]?.data;

        return data ?? null;
    };

}