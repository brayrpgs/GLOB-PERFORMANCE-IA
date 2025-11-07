// A single user participating in a project
export interface ProjectUser {
    user_project_id: number;
    user_id: number;
    username: string;
    email: string;
    role: string;
    productivity: number | null;
}

// Sprint related to an issue
export interface Sprint {
    id: number;
    name: string;
    date_init: string | null;
    date_end: string | null;
}

// The user assigned to an issue 
export interface AssignedUser {
    username: string;
    email: string;
}

// A single issue record from the DB
export interface Issue {
    issue_id: number;
    summary: string;
    description: string;
    status_issue: string;
    due_date: string | null;
    resolve_at: string | null;
    votes: number | null;
    story_points: number | null;
    user_assigned: AssignedUser | null;
    sprint: Sprint | null;
}

// The main project information
export interface Project {
    id: number;
    name: string;
    description: string;
    status: string;
    progress: number;
    date_init: string;
    date_end: string;
}

// The complete project data returned from FN_GET_ALL_PROJECT_DATA
export interface ProjectData {
    project: Project;
    users: ProjectUser[];
    issues: Issue[];
    lastTimeFetched?: Date;
}