"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function AuthedPage() {
    const router = useRouter();

    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [result, setResult] = useState("");

    // Check Firebase login
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                router.replace("/");
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, [router]);

    // Call protected API
    const handleCall = async () => {
        try {
            if (!user) return;

            setResult("Loading...");

            // Get Firebase ID token
            const token = await user.getIdToken();

            // Send token to NestJS
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/authed`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const data = await response.text();

            // Display response
            setResult(`${response.status}: ${data}`);

        } catch (error) {
            setResult(`Error: ${String(error)}`);
        }
    };

    // Logout
    const handleLogout = async () => {
        await signOut(auth);
        router.replace("/");
    };

    if (loading || !user) {
        return <p>Loading...</p>;
    }

    return (
        <main style={{
            backgroundColor: "black",
            color: "white",
            minHeight: "100vh",
            padding: "20px",
            fontFamily: "Arial, sans-serif"
        }}>

            <p style={{ color: "#aaa", fontSize: "13px" }}>
                Logged in as {user.email}
            </p>

            <button
                onClick={handleCall}
                style={{
                    backgroundColor: "#3048c7",
                    color: "white",
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: "4px",
                    marginRight: "6px",
                    cursor: "pointer"
                }}
            >
                Call
            </button>

            <button
                onClick={handleLogout}
                style={{
                    backgroundColor: "black",
                    color: "white",
                    padding: "8px 12px",
                    border: "1px solid #777",
                    borderRadius: "4px",
                    cursor: "pointer"
                }}
            >
                Logout
            </button>

            <p style={{ color: "#aaa", fontSize: "13px" }}>
                {result}
            </p>

        </main>
    );
}
