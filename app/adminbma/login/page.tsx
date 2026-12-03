import { Suspense } from "react";
import AdminLoginPage from "./components/LoginPage";

export default function Page() {
    return (
        <div className="w-full my-10">
            <Suspense fallback={<div>Loading...</div>}>
                <AdminLoginPage />
            </Suspense>
        </div>
    );
}