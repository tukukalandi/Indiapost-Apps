import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { AppRecord, CATEGORIES } from "../types";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { ArrowLeft, Trash2, Edit } from "lucide-react";

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [myApps, setMyApps] = useState<AppRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingApps, setLoadingApps] = useState(false);

  const fetchMyApps = async (uid: string) => {
    setLoadingApps(true);
    try {
      const q = query(collection(db, "apps"), where("authorUid", "==", uid));
      const sn = await getDocs(q);
      const apps = sn.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AppRecord[];
      apps.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMyApps(apps);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        fetchMyApps(u.uid);
      } else {
        setMyApps([]);
        setEditingId(null);
      }
    });
    return () => unsub();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setHtmlContent(content);
      if (!title) {
        // use filename without extension
        setTitle(file.name.replace(/\.[^/.]+$/, ""));
      }
    };
    reader.readAsText(file);
  };

  const handleEdit = (app: AppRecord) => {
    setEditingId(app.id);
    setTitle(app.title);
    setDescription(app.description);
    setCategory(app.category || "");
    setHtmlContent(app.htmlContent);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory("");
    setHtmlContent("");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this app?")) return;
    try {
      await deleteDoc(doc(db, "apps", id));
      setMyApps(prev => prev.filter(app => app.id !== id));
      if (editingId === id) {
        handleCancelEdit();
      }
      setMessage({ type: 'success', text: "App deleted successfully." });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || "Failed to delete app." });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (!title.trim() || !htmlContent.trim()) {
      setMessage({ type: 'error', text: "Title and HTML content are required." });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      if (editingId) {
        await updateDoc(doc(db, "apps", editingId), {
          title,
          description,
          category,
          htmlContent
        });
        setMessage({ type: 'success', text: "App updated successfully!" });
      } else {
        await addDoc(collection(db, "apps"), {
          title,
          description,
          category,
          htmlContent,
          authorUid: user.uid,
          createdAt: serverTimestamp()
        });
        setMessage({ type: 'success', text: "App uploaded successfully!" });
      }
      setTitle("");
      setDescription("");
      setCategory("");
      setHtmlContent("");
      setEditingId(null);
      fetchMyApps(user.uid);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || "Failed to update app." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
     return <div className="min-h-screen flex items-center justify-center bg-gray-50"><p>Loading...</p></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-indiapost-red shadow-sm border-b-4 border-indiapost-yellow sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-white hover:text-gray-200">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <span className="text-xl font-bold text-white tracking-tight">Admin Portal</span>
          </div>
          {user && (
            <div className="flex items-center space-x-4">
              <span className="text-sm text-white hidden sm:inline-block">{user.email}</span>
              <Button variant="ghost" onClick={handleLogout} className="text-white hover:bg-indiapost-red-hover hover:text-white">Log out</Button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 sm:py-12">
        {!user ? (
          <Card className="max-w-md mx-auto text-center py-8 sm:py-12 mt-4">
            <CardHeader>
              <CardTitle className="text-2xl">Admin Login</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-8">Sign in to upload and manage web applications.</p>
              <Button onClick={handleLogin} className="w-full">Sign in with Google</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>{editingId ? "Edit App" : "Upload New App"}</CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
              {message && (
                <div className={`p-4 mb-6 rounded-md text-sm ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                  {message.text}
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Upload HTML File</label>
                  <label className="flex w-full cursor-pointer items-center justify-center rounded-md border-2 border-dashed border-gray-300 bg-gray-50 px-6 pt-5 pb-6 hover:bg-gray-100 transition-colors">
                     <div className="space-y-1 text-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true">
                          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="flex text-sm text-gray-600">
                          <span className="relative rounded-md font-medium text-indiapost-red hover:text-indiapost-red-hover focus-within:outline-none focus-[...]:ring-2 focus-[...]:ring-indiapost-red">
                            Upload a file
                          </span>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-gray-500">HTML file only</p>
                     </div>
                     <input type="file" accept=".html" className="sr-only" onChange={handleFileChange} />
                  </label>
                </div>
                
                <div className="relative">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-2 text-sm text-gray-500">OR PASTE CODE</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">App Title *</label>
                    <Input 
                      id="title" 
                      value={title} 
                      onChange={e => setTitle(e.target.value)} 
                      placeholder="e.g., Simple Calculator" 
                      required 
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="desc" className="block text-sm font-medium text-gray-700 mb-1">Short Description</label>
                    <Input 
                      id="desc" 
                      value={description} 
                      onChange={e => setDescription(e.target.value)} 
                      placeholder="A short description of what this app does" 
                    />
                  </div>

                  <div>
                    <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select
                      id="category"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">Select a category (optional)</option>
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="html" className="block text-sm font-medium text-gray-700 mb-1">HTML Code *</label>
                    <Textarea 
                      id="html" 
                      value={htmlContent} 
                      onChange={e => setHtmlContent(e.target.value)} 
                      placeholder="<!DOCTYPE html><html>..." 
                      className="font-mono text-xs min-h-[300px]"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (editingId ? "Updating..." : "Publishing...") : (editingId ? "Update App" : "Publish App")}
                  </Button>
                  {editingId && (
                    <Button type="button" variant="outline" onClick={handleCancelEdit} className="ml-2">
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>My Uploaded Apps</CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
              {loadingApps ? (
                <p className="text-gray-500 text-sm">Loading your apps...</p>
              ) : myApps.length > 0 ? (
                <div className="space-y-4">
                  {myApps.map(app => (
                    <div key={app.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-md bg-white">
                      <div className="mb-4 sm:mb-0">
                        <h4 className="font-semibold text-gray-900">{app.title} {app.category && <span className="ml-2 inline-flex items-center rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">{app.category}</span>}</h4>
                        <p className="text-sm text-gray-500 line-clamp-1">{app.description}</p>
                      </div>
                      <div className="flex space-x-2 shrink-0">
                        <Button size="sm" variant="outline" onClick={() => handleEdit(app)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(app.id)}>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">You haven't uploaded any apps yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
        )}
      </main>
    </div>
  );
}
