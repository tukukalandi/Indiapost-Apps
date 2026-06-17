import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { AppRecord } from "../types";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "../components/ui/Button";

export default function AppView() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<AppRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchApp() {
      if (!id) return;
      try {
        const docRef = doc(db, "apps", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setApp({ id: docSnap.id, ...docSnap.data() } as AppRecord);
        } else {
          setError("App not found");
        }
      } catch (err: any) {
        setError(err.message || "Failed to load the app");
      } finally {
        setLoading(false);
      }
    }
    fetchApp();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading app environment...</p>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">{error || "App not found"}</h2>
        <Link to="/">
          <Button variant="outline">Return Home</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col bg-white overflow-hidden">
      <header className="h-14 bg-indiapost-red border-b-4 border-indiapost-yellow text-white flex items-center px-4 justify-between shrink-0">
        <div className="flex items-center space-x-4">
          <Link to="/" className="text-white hover:text-gray-200 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-white">{app.title}</span>
            <span className="text-xs text-white max-w-[200px] truncate hidden md:inline-block opacity-80">
              {app.description}
            </span>
          </div>
        </div>
        <div>
           {/* If we want we could add a button to open in new tab etc, but we use an iframe so it's inside this app */}
        </div>
      </header>
      <main className="flex-1 w-full relative">
        <iframe
          title={app.title}
          srcDoc={app.htmlContent}
          className="absolute inset-0 w-full h-full border-none bg-white"
          sandbox="allow-scripts allow-forms allow-same-origin"
        />
      </main>
    </div>
  );
}
