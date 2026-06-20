import { Request, Response, NextFunction } from 'express';
interface AppError extends Error {
    statusCode?: number;
}
export declare const errorHandler: (err: AppError, _req: Request, res: Response, _next: NextFunction) => void;
export declare class ApiError extends Error {
    statusCode: number;
    constructor(statusCode: number, message: string);
}
export {};
//# sourceMappingURL=errorHandler.d.ts.map