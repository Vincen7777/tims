export interface LoginInput {
    username: string;
    password: string;
}
export interface AuthResponse {
    token: string;
    user: {
        id: string;
        username: string;
        nama: string;
        role: string;
    };
}
export declare function login(input: LoginInput): Promise<AuthResponse>;
//# sourceMappingURL=authService.d.ts.map