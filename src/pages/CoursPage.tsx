import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RotateCw, DownloadCloud, File, FileText, UploadCloud, Edit, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

interface Course {
  id: string;
  title: string;
  type: string;
  size?: number | string;
  author: string;
  original_filename: string;
  upload_date?: string;
  module_id?: string;
  module_name?: string;
}

interface Module {
  id: string;
  name: string;
}

const API_BASE_URL = "http://localhost:8001";

const CoursPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isModulesLoading, setIsModulesLoading] = useState(false);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModule, setSelectedModule] = useState("");

  const validateAuth = () => {
    if (!user?.email) {
      console.error("User email not available:", user?.email);
      toast.error("User email not available - please log in again");
      return false;
    }
    return true;
  };

  useEffect(() => {
    console.log("Current modules state:", modules);
    console.log("Selected module:", selectedModule);
  }, [modules, selectedModule]);

  // Fetch teacher's modules
  const fetchModules = async () => {
    if (!user?.email) {
      toast.error("User email not available");
      return;
    }

    try {
      setIsModulesLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/teacher-modules`, {
        headers: {
          Authorization: `${user?.role}:${user?.email}`
        }
      });
      setModules(response.data);
    } catch (error: any) {
      console.error("Error loading modules:", error);
      toast.error(`Failed to load modules: ${error.response?.data?.detail || error.message}`);
    } finally {
      setIsModulesLoading(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      await fetchCourses();
      if (user?.role === "teacher" || user?.role === "admin") {
        await fetchModules();
      }
    };

    fetchData();
  }, [user?.role, user?.email]);

  const fetchCourses = async () => {
  if (!validateAuth()) return;

  try {
    setIsLoading(true);
    const response = await axios.get(`${API_BASE_URL}/api/files`, {
      headers: {
        Authorization: `${user?.role}:${user?.email}`
      }
    });
    
    setCourses(response.data.map((course: any) => ({
      ...course,
      size: typeof course.size === 'number' 
        ? `${(course.size / (1024 * 1024)).toFixed(1)} MB` 
        : course.size,
      upload_date: course.upload_date ? new Date(course.upload_date).toLocaleDateString() : undefined
    })));
  } catch (error: any) {
    console.error("Error loading courses:", error);
    toast.error(`Failed to load courses: ${error.response?.data?.detail || error.message}`);
  } finally {
    setIsLoading(false);
  }
};

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !file || !selectedModule) {
      toast.error("Please fill all fields");
      return;
    }
    if (!validateAuth()) return;

    try {
      setIsLoading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      formData.append("author", user?.name || "Unknown");
      formData.append("module_id", selectedModule);
  
      console.log("Uploading file:", {
        title,
        file: file.name,
        module_id: selectedModule,
        size: file.size
      });
      
      const response = await axios.post(`${API_BASE_URL}/api/upload`, formData, {
        headers: {
          Authorization: `${user?.role}:${user?.email}`,
          "Content-Type": "multipart/form-data"
        }
      });
      
      console.log("Upload response:", response.data);
      
      setCourses(prev => [
        ...prev,
        {
          ...response.data,
          size: typeof response.data.size === 'number' 
            ? `${(response.data.size / (1024 * 1024)).toFixed(1)} MB` 
            : response.data.size
        }
      ]);
      
      setTitle("");
      setFile(null);
      setSelectedModule("");
      toast.success("Course added successfully");
    } catch (error: any) {
      console.error("Full upload error:", error);
      console.error("Error response:", error.response?.data);
      toast.error(`Upload failed: ${error.response?.data?.detail || error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (courseId: string, originalFilename: string) => {
    try {
      const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
      if (!uuidRegex.test(courseId)) {
        toast.error("Invalid file identifier");
        return;
      }
  
      const response = await axios.get(
        `${API_BASE_URL}/api/download/${courseId}`,
        {
          responseType: "blob",
          headers: {
            Authorization: `${user?.role}:${user?.email}`,
          },
        }
      );
  
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", originalFilename);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.remove();
      window.URL.revokeObjectURL(url);
  
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Download failed. Check console for details.");
    }
  };

  const handleDelete = async (courseId: string) => {
    try {
      if (!window.confirm("Are you sure you want to delete this file?")) return;
      
      await axios.delete(`${API_BASE_URL}/api/files/${courseId}`, {
        headers: {
          Authorization: `${user?.role}:${user?.email}`
        }
      });
      
      setCourses(prev => prev.filter(course => course.id !== courseId));
      toast.success("File deleted successfully");
    } catch (error) {
      toast.error("Failed to delete file");
      console.error(error);
    }
  };

  const handleUpdateTitle = async (courseId: string, currentTitle: string) => {
    const newTitle = prompt("Enter new title:", currentTitle);
    if (!newTitle || newTitle.trim() === "") return;

    try {
      const formData = new FormData();
      formData.append("title", newTitle);
      
      const response = await axios.put(
        `${API_BASE_URL}/api/files/${courseId}`,
        formData,
        { 
          headers: {
            Authorization: `${user?.role}:${user?.email}`,
            "Content-Type": "multipart/form-data"
          }
        }
      );
      
      setCourses(prev => prev.map(course => 
        course.id === courseId ? { ...course, title: response.data.title } : course
      ));
      
      toast.success("File title updated successfully");
    } catch (error) {
      toast.error("Failed to update file title");
      console.error(error);
    }
  };

  const handleUpdateFile = async (courseId: string, currentFilename: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.docx,.pptx';
  
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || !files[0]) return;
  
      if (!window.confirm(`Replace ${currentFilename} with ${files[0].name}?`)) return;
  
      try {
        const formData = new FormData();
        formData.append("file", files[0]);
        
        const response = await axios.put(
          `${API_BASE_URL}/api/files/${courseId}/content`,
          formData,
          { 
            headers: {
              Authorization: `${user?.role}:${user?.email}`,
              "Content-Type": "multipart/form-data"
            }
          }
        );
          await fetchCourses();
        toast.success("File content updated successfully");
      } catch (error) {
        toast.error("Failed to update file content");
        console.error(error);
      }
    };
    
    input.click();
  };

  const getFileIcon = (type: string) => {
    const lowerType = type.toLowerCase();
    switch (lowerType) {
      case "pdf":
        return <File className="text-red-500" />;
      case "docx":
        return <FileText className="text-blue-500" />;
      case "pptx":
        return <FileText className="text-orange-500" />;
      default:
        return <File />;
    }
  };

  if (isLoading) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-[#2a5086]">Cours en ligne</h1>
        <Button 
          variant="outline" 
          onClick={fetchCourses} 
          disabled={isLoading}
          className="border-[#2a5086]/30 text-[#2a5086] hover:bg-[#259056]/10"
        >
          <RotateCw size={18} className={`mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Actualiser
        </Button>
      </div>
  
      <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
        <div className="lg:col-span-2">
          <Card className="border-2 border-[#2a5086]/20 shadow-sm">
            <CardHeader className="bg-[#2a5086]/10  border-b-2 border-[#2a5086]/20">
              <CardTitle className="text-[#2a5086]">Ressources disponibles</CardTitle>
              <CardDescription className="text-[#2a5086]/80">
                Téléchargez les cours disponibles
              </CardDescription>
            </CardHeader>
            <CardContent>
              {courses.length === 0 ? (
                <div className="text-center py-8 text-[#2a5086]/60">
                  {isLoading ? "Chargement..." : "Aucun cours disponible"}
                </div>
              ) : (
                <div className="rounded-xl mt-6 overflow-hidden border-2 border-[#2a5086]/20">
                  <div className="grid grid-cols-12 bg-[#2a5086]/10 p-4 font-semibold text-[#2a5086]">
                    <div className="col-span-3">Titre</div>
                    <div className="col-span-2">Type</div>
                    <div className="col-span-2">Taille</div>
                    <div className="col-span-2">Module</div>
                    <div className="col-span-2">Auteur</div>
                    <div className="col-span-1">Actions</div>
                  </div>
                  {courses.map((course) => (
                    <div 
                      key={course.id} 
                      className="grid grid-cols-12 p-4 items-center border-t-2 border-[#2a5086]/10 hover:bg-[#259056]/05 transition-colors"
                    >
                      <div className="col-span-3 flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#2a5086]/10 text-[#2a5086]">
                          {getFileIcon(course.type)}
                        </div>
                        <div>
                          <p className="font-medium">{course.title}</p>
                        </div>
                      </div>
                      
                      <div className="col-span-2">
                        <span className="px-2 py-1 bg-[#259056]/10 text-[#259056] rounded-md text-sm">
                          {course.type.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="col-span-2 text-sm text-[#2a5086]/80">{course.size}</div>
                      
                      <div className="col-span-2">
                        {course.module_name ? (
                          <span className="px-2 py-1 bg-[#259056]/10 text-[#259056] rounded-full text-sm">
                            {course.module_name}
                          </span>
                        ) : (
                          <span className="text-[#2a5086]/40 text-sm">N/A</span>
                        )}
                      </div>
                      
                      <div className="col-span-2 text-sm text-[#2a5086]/80">{course.author}</div>
                      
                      <div className="col-span-1 flex gap-2 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[#2a5086] hover:bg-[#259056]/10"
                          onClick={() => handleDownload(course.id, course.original_filename)}
                        >
                          <DownloadCloud size={16} />
                        </Button>
                        
                        {(user?.role === "teacher" || user?.role === "admin") && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#2a5086] hover:bg-[#259056]/10"
                              onClick={() => handleUpdateTitle(course.id, course.title)}
                            >
                              <Edit size={16} />
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-[#2a5086] hover:bg-[#259056]/10"
                              onClick={() => handleUpdateFile(course.id, course.original_filename)}
                            >
                              <RefreshCw size={16} />
                            </Button>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:bg-red-100"
                              onClick={() => handleDelete(course.id)}
                            >
                              <Trash2 size={16} />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
  
        {(user?.role === "teacher" || user?.role === "admin") && (
          <div className="lg:col-span-1 ">
            <Card className="border-2 border-[#2a5086]/20 shadow-sm">
              <CardHeader className="bg-[#2a5086]/10 border-b-2 border-[#2a5086]/20">
                <CardTitle className="text-[#2a5086]">Ajouter un cours</CardTitle>
                <CardDescription className="text-[#2a5086]/80">
                  {user?.role === "admin" 
                    ? "Ajouter de nouveaux cours en tant qu'administrateur" 
                    : "Partagez vos supports de cours"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-4">
                  <div className="space-y-2 mt-6">
                    <Label htmlFor="title" className="text-[#2a5086]">Titre du cours</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="border-2 border-[#2a5086]/30 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
                      placeholder="Introduction à la programmation"
                      disabled={isLoading}
                    />
                  </div>
  
                  <div className="space-y-2">
                    <Label htmlFor="module" className="text-[#2a5086]">Module</Label>
                    <select
                      id="module"
                      value={selectedModule}
                      onChange={(e) => setSelectedModule(e.target.value)}
                      className="w-full p-2 border-2 border-[#2a5086]/20 rounded-lg focus:border-[#2a5086] focus:ring-[#2a5086]/20 text-[#2a5086] bg-white"
                      disabled={isLoading}
                      required
                    >
                      <option value="">Sélectionnez un module</option>
                      {modules.length > 0 ? (
                        modules.map((module) => (
                          <option key={module.id} value={module.id}>
                            {module.name}
                          </option>
                        ))
                      ) : (
                        <option value="" disabled>Aucun module disponible</option>
                      )}
                    </select>
                  </div>
  
                  <div className="space-y-2">
                    <Label htmlFor="file" className="text-[#2a5086]">Fichier</Label>
                    <Input
                      id="file"
                      type="file"
                      onChange={handleFileChange}
                      className="border-2 border-[#2a5086]/30 file:text-[#2a5086] file:bg-[#259056]/10 file:border-0 file:rounded-lg file:mr-4"
                      accept=".pdf,.docx,.pptx"
                      disabled={isLoading}
                    />
                  </div>
  
                  <Button 
                    type="submit" 
                    className="w-full bg-[#2a5086] hover:bg-[#259056] h-12 text-white font-semibold transition-colors"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      "Envoi en cours..."
                    ) : (
                      <>
                        <UploadCloud size={18} className="mr-2" />
                        Publier
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
export default CoursPage;