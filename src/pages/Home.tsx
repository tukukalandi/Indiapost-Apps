import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { db } from "../lib/firebase";
import { AppRecord, CATEGORIES } from "../types";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Search, Copy, Check } from "lucide-react";

export default function Home() {
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchApps() {
      try {
        const q = query(collection(db, "apps"), orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        const appsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as AppRecord[];
        setApps(appsData);
      } catch (error) {
        console.error("Error fetching apps:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchApps();
  }, []);

  const handleCopyLink = (e: React.MouseEvent, appId: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(`${window.location.origin}/app/${appId}`);
    setCopiedId(appId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredApps = apps.filter(app => {
    const matchesSearch = app.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || app.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-indiapost-red shadow-sm border-b-4 border-indiapost-yellow sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xl font-bold text-white tracking-tight">India Post Apps</span>
          </div>
          <Link to="/admin">
            <Button variant="outline" size="sm" className="bg-white text-indiapost-red border-none hover:bg-gray-100">Admin</Button>
          </Link>
        </div>
      </header>
      
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8 md:flex md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">Explore Apps</h1>
            <p className="mt-2 text-base sm:text-lg text-gray-600">Discover and launch web applications uploaded by the community.</p>
          </div>
          <div className="mt-4 md:mt-0 relative max-w-md w-full shrink-0">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search apps by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full"
            />
          </div>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory("All")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              selectedCategory === "All"
                ? "bg-gray-900 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
          >
            All
          </button>
          {CATEGORIES.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                selectedCategory === category
                  ? "bg-gray-900 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4].map(n => (
              <Card key={n} className="animate-pulse h-[200px]" />
            ))}
          </div>
        ) : filteredApps.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredApps.map((app, index) => {
              const colorClasses = [
                "bg-blue-50 border-2 border-blue-300 hover:border-blue-500",
                "bg-emerald-50 border-2 border-emerald-300 hover:border-emerald-500",
                "bg-amber-50 border-2 border-amber-300 hover:border-amber-500",
                "bg-fuchsia-50 border-2 border-fuchsia-300 hover:border-fuchsia-500",
                "bg-rose-50 border-2 border-rose-300 hover:border-rose-500",
                "bg-indigo-50 border-2 border-indigo-300 hover:border-indigo-500",
              ];
              const cardColor = colorClasses[index % colorClasses.length];
              
              return (
              <Card key={app.id} className={`hover:shadow-md transition-shadow flex flex-col ${cardColor}`}>
                <CardHeader>
                  <CardTitle className="text-xl flex items-center justify-between">
                    <span>{app.title}</span>
                    {app.category && (
                      <span className="ml-2 inline-flex items-center rounded-md bg-white/50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/20">
                        {app.category}
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <p className="text-sm text-gray-700 mb-6 flex-1 line-clamp-3">{app.description}</p>
                  <div className="mt-auto flex space-x-2">
                    <Link to={`/app/${app.id}`} className="flex-1">
                      <Button className="w-full">Launch App</Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="shrink-0 px-3 bg-white"
                      onClick={(e) => handleCopyLink(e, app.id)}
                      title="Copy Link"
                    >
                      {copiedId === app.id ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4 text-gray-600" />}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )})}
          </div>
        ) : apps.length > 0 ? (
          <div className="text-center py-20 bg-white rounded-lg border border-dashed border-gray-300">
            <h3 className="mt-2 text-sm font-semibold text-gray-900">No matching apps</h3>
            <p className="mt-1 text-sm text-gray-500">Try adjusting your search query or selected category.</p>
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-lg border border-dashed border-gray-300">
            <h3 className="mt-2 text-sm font-semibold text-gray-900">No apps available</h3>
            <p className="mt-1 text-sm text-gray-500">Check back later or become an admin to add one.</p>
          </div>
        )}
      </main>
    </div>
  );
}
