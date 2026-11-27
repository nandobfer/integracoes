/** Formatos padronizados de resposta da API (mesmos do Smart Desk + cursor). */
interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    code?: string;
    details?: unknown;
    message?: string;
}
interface PaginatedResponse<T> extends ApiResponse<T[]> {
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
interface CursorResponse<T> {
    items: T[];
    nextCursor: string | null;
}

export type { ApiResponse, CursorResponse, PaginatedResponse };
