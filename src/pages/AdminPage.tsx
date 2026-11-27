import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertCircle, UserPlus, Users, Loader2, X, Edit, Trash2, MoreVertical } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type Department = {
  id: string;
  name: string;
};

type Filiere = {
  id: string;
  name: string;
  department_id;
};

type Module = {
  id: string;
  name: string;
  filiere_id: string;
  description?: string;
};

type User = {
  id: string;
  first_name?: string;
  last_name?: string;
  name: string;
  email: string;
  role: string;
  cne?: string | null;
  cin?: string | null;  
  birth_date?: string | null;
  departments?: string[] | null;
  filieres?: string[] | null;
  modules?: string[] | null;
  current_department?: string | null;
  current_filiere?: string | null;
  study_type?: string | null;
  generated_password?: string;
};

type UserUpdate = {
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  current_department_id?: string;
  current_filiere_id?: string;
  study_type?: string;
  departments?: string[];
  filieres?: string[];
  modules?: string[];
};

const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingUser, setCreatingUser] = useState(false);
  const [activeTab, setActiveTab] = useState("students");
  
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentEditUser, setCurrentEditUser] = useState<User | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({
    firstName: "",
    lastName: "",
    role: "student",
    cne: "",
    cin: "",  // Add this line
    birthDate: "",
    departments: [] as string[],
    filieres: [] as string[],
    modules: [] as string[],
    current_department_id: "",
    current_filiere_id: "",
    study_type: "normal"
  });

  const [editUser, setEditUser] = useState({
    firstName: "",
    lastName: "",
    birth_date: "",
    role: "",
    current_department_id: "",
    current_filiere_id: "",
    study_type: "normal",
    departments: [] as string[],
    filieres: [] as string[],
    modules: [] as string[]
  });

  useEffect(() => {
    if (user?.role === "admin") {
      fetchUsers();
      fetchDepartments(); 
    }
  }, [user]);

  const validateCNE = (cne: string) => {
    // Moroccan CNE format: 1 letter followed by 8-10 digits
    return /^[A-Za-z]\d{8,10}$/.test(cne);
  };
  
  const validateCIN = (cin: string) => {
    // Moroccan CIN format: 1-2 letters followed by 5-6 digits
    return /^[A-Za-z]{1,2}\d{5,6}$/.test(cin);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:8003/admin/users", {
        credentials: 'include'
      });
      if (!response.ok) throw new Error("Failed to fetch users");
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      toast.error("Error loading users");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };
  
  const fetchDepartments = async () => {
    try {
      const response = await fetch("http://localhost:8003/admin/departments");
      if (!response.ok) throw new Error("Failed to fetch departments");
      setDepartments(await response.json());
    } catch (error) {
      console.error("Error loading departments:", error);
    }
  };

  const fetchFilieres = async (departmentId: string) => {
    try {
      const response = await fetch(
        `http://localhost:8003/admin/filieres/${departmentId}`
      );
      if (!response.ok) throw new Error("Failed to fetch filieres");
      setFilieres(await response.json());
    } catch (error) {
      console.error("Error loading filieres:", error);
    }
  };

  const handleEditClick = async (user: User) => {
    setCurrentEditUser(user);
    const [firstName, lastName] = user.name.split(' ');
    
    // Set immediate available data
    setEditUser({
      firstName: firstName || '',
      lastName: lastName || '',
      birth_date: user.birth_date || "",
      role: user.role,
      current_department_id: "", 
      current_filiere_id: "",
      study_type: user.study_type || "normal",
      departments: [],
      filieres: [],
      modules: []
    });
  
    setEditDialogOpen(true);
  
    try {
      if (user.role === "student") {
        // STUDENT LOGIC
        const dept = departments.find(d => d.name === user.current_department);
        if (dept) {
          setEditUser(prev => ({ ...prev, current_department_id: dept.id }));
          await fetchFilieres(dept.id);
          const filiere = filieres.find(f => f.name === user.current_filiere);
          if (filiere) {
            setEditUser(prev => ({ ...prev, current_filiere_id: filiere.id }));
          }
        }
      } else if (user.role === "teacher") {
        // TEACHER OPTIMIZED LOGIC
        const departmentIds = user.departments?.map(deptName => 
          departments.find(d => d.name === deptName)?.id || ""
        ).filter(id => id) || [];
  
        // Fetch all filieres for these departments in parallel
        const filieresData = await Promise.all(
          departmentIds.map(id => 
            fetch(`http://localhost:8003/admin/filieres/${id}`)
              .then(res => res.json())
              .catch(() => [])
          )
        );
        const allFilieres = filieresData.flat();
        setFilieres(allFilieres);
  
        // Get filiere IDs
        const filiereIds = user.filieres?.map(filiereName => 
          allFilieres.find(f => f.name === filiereName)?.id || ""
        ).filter(id => id) || [];
  
        // Fetch all modules in parallel
        const modulesData = await Promise.all(
          filiereIds.map(id => 
            fetch(`http://localhost:8003/admin/modules/${id}`)
              .then(res => res.json())
              .catch(() => [])
          )
        );
        const allModules = modulesData.flat();
        setModules(allModules);
  
        // Set final state
        setEditUser(prev => ({
          ...prev,
          departments: departmentIds,
          filieres: filiereIds,
          modules: user.modules?.map(moduleName => 
            allModules.find(m => m.name === moduleName)?.id || ""
          ).filter(id => id) || []
        }));
      }
    } catch (error) {
      toast.error("Failed to load user data");
      console.error(error);
    }
  };
  
const handleUpdateUser = async () => {
  if (!currentEditUser) return;

  try {
    // Prepare update data with backend-compatible field names
    const updateData: any = {};
    
    // Convert field names to match backend
    if (editUser.firstName !== currentEditUser.first_name) {
      updateData.first_name = editUser.firstName;
    }
    
    if (editUser.lastName !== currentEditUser.last_name) {
      updateData.last_name = editUser.lastName;
    }

    if (currentEditUser.role === "student") {
      if (editUser.current_department_id !== currentEditUser.current_department) {
        updateData.current_department_id = editUser.current_department_id || null;
      }
      if (editUser.current_filiere_id !== currentEditUser.current_filiere) {
        updateData.current_filiere_id = editUser.current_filiere_id || null;
      }
      if (editUser.study_type !== currentEditUser.study_type) {
        updateData.study_type = editUser.study_type;
      }
    } else if (currentEditUser.role === "teacher") {
      // Compare arrays for changes
      const currentDepts = currentEditUser.departments || [];
      const newDepts = editUser.departments || [];
      if (JSON.stringify(currentDepts.sort()) !== JSON.stringify(newDepts.sort())) {
        updateData.departments = newDepts;
      }

      const currentFilieres = currentEditUser.filieres || [];
      const newFilieres = editUser.filieres || [];
      if (JSON.stringify(currentFilieres.sort()) !== JSON.stringify(newFilieres.sort())) {
        updateData.filieres = newFilieres;
      }

      const currentModules = currentEditUser.modules || [];
      const newModules = editUser.modules || [];
      if (JSON.stringify(currentModules.sort()) !== JSON.stringify(newModules.sort())) {
        updateData.modules = newModules;
      }
    }

    const response = await fetch(`http://localhost:8003/admin/users/${currentEditUser.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: 'include',
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Failed to update user");
    }

    const result = await response.json();
    
    // Show success message with new credentials if email/password changed
    if (result.new_email || result.new_password) {
      toast.success(
        <div className="space-y-2">
          <p className="font-semibold">User updated successfully!</p>
          {result.new_email && (
            <p>New Email: <span className="font-mono">{result.new_email}</span></p>
          )}
          {result.new_password && (
            <>
              <p>New Password: <span className="font-mono">{result.new_password}</span></p>
              <p className="text-sm text-yellow-600">
                Please save this password as it won't be shown again.
              </p>
            </>
          )}
        </div>,
        { duration: 15000 }
      );
    } else {
      toast.success("User updated successfully");
    }

    fetchUsers(); // Refresh the user list
    setEditDialogOpen(false);
  } catch (error: any) {
    toast.error(error.message || "Error updating user");
    console.error(error);
  }
};

  const handleDeleteClick = (userId: string) => {
    setUserToDelete(userId);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;

    try {
      const response = await fetch(`http://localhost:8003/admin/users/${userToDelete}`, {
        method: "DELETE",
        credentials: 'include',
      });

      if (!response.ok) throw new Error("Failed to delete user");

      toast.success("User deleted successfully");
      fetchUsers();
    } catch (error) {
      toast.error("Error deleting user");
      console.error(error);
    } finally {
      setDeleteConfirmOpen(false);
      setUserToDelete(null);
    }
  };

  const fetchFilieresForDepartments = async (departmentIds: string[]) => {
    try {
      const allFilieres = await Promise.all(
        departmentIds.map(id => 
          fetch(`http://localhost:8003/admin/filieres/${id}`, { credentials: 'include' })
            .then(res => res.json())
            .catch(() => []) // Return empty array if request fails
        )
      );
      // Combine all filieres and remove duplicates
      const combinedFilieres = allFilieres.flat();
      const uniqueFilieres = combinedFilieres.filter(
        (filiere, index, self) => index === self.findIndex(f => f.id === filiere.id)
      );
      setFilieres(uniqueFilieres);
    } catch (error) {
      console.error("Error loading filieres:", error);
      toast.error("Failed to load filieres");
      setFilieres([]);
    }
  };
  
  const fetchModules = async (filiereIds: string[]) => {
    try {
      const allModules = await Promise.all(
        filiereIds.map(id => 
          fetch(`http://localhost:8003/admin/modules/${id}`, { credentials: 'include' })
            .then(res => res.json())
            .catch(() => [])
        )
      );
      // Combine all modules and remove duplicates
      const combinedModules = allModules.flat();
      const uniqueModules = combinedModules.filter(
        (module, index, self) => index === self.findIndex(m => m.id === module.id)
      );
      setModules(uniqueModules);
    } catch (error) {
      console.error("Error loading modules:", error);
      toast.error("Failed to load modules");
      setModules([]);
    }
  };
  const validateForm = () => {
  if (!newUser.firstName.trim() || !newUser.lastName.trim()) {
    toast.error("First name and last name are required");
    return false;
  }
  
  if (newUser.role === "student") {
    if (!newUser.cne) {
      toast.error("CNE is required for students");
      return false;
    }
    if (!validateCNE(newUser.cne)) {
      toast.error("CNE must be in format: 1 letter followed by 8-10 digits");
      return false;
    }
    if (!newUser.current_department_id) {
      toast.error("Department is required for students");
      return false;
    }
    if (!newUser.current_filiere_id) {
      toast.error("Filiere is required for students");
      return false;
    }
    if (!newUser.study_type) {
      toast.error("Study type is required for students");
      return false;
    }
  }
  
  if (newUser.role === "teacher") {
    if (!newUser.cin) {
      toast.error("CIN is required for teachers");
      return false;
    }
    if (!validateCIN(newUser.cin)) {
      toast.error("CIN must be in format: 1-2 letters followed by 5-6 digits");
      return false;
    }
    if (newUser.departments.length === 0) {
      toast.error("At least one department is required for teachers");
      return false;
    }
    if (newUser.filieres.length === 0) {
      toast.error("At least one filiere is required for teachers");
      return false;
    }
    if (newUser.modules.length === 0) {
      toast.error("At least one module is required for teachers");
      return false;
    }
  }
  
  return true;
};

const handleCreateUser = async () => {
  if (!validateForm()) return;
  
  try {
    setCreatingUser(true);
    const userData = {
      first_name: newUser.firstName,
      last_name: newUser.lastName,
      role: newUser.role,
      cin: newUser.cin,
      ...(newUser.role === "student" ? {
        cne: newUser.cne,
        birth_date: newUser.birthDate,
        current_department_id: newUser.current_department_id,
        current_filiere_id: newUser.current_filiere_id,
        study_type: newUser.study_type
      } : {}),
      ...(newUser.role === "teacher" ? {
        departments: newUser.departments,
        filieres: newUser.filieres,
        modules: newUser.modules
      } : {})
    };
    
    const response = await fetch("http://localhost:8003/admin/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: 'include',
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Failed to create user");
    }

    const createdUser = await response.json();
    
    toast.success(
      <div className="space-y-2">
        <p className="font-semibold">User created successfully!</p>
        <p>Email: <span className="font-mono">{createdUser.email}</span></p>
        <p>Password: <span className="font-mono">{createdUser.generated_password}</span></p>
        <p className="text-sm text-yellow-600">Please save this password as it won't be shown again.</p>
      </div>,
      { duration: 15000 }
    );

    // Reset form
    setNewUser({
      firstName: "",
      lastName: "",
      role: "student",
      cne: "",
      cin: "",
      birthDate: "",
      departments: [],
      filieres: [],
      modules: [],
      current_department_id: "",
      current_filiere_id: "",
      study_type: "normal"
    });
    
    // Force refresh the users list
    await fetchUsers();
    setActiveTab(newUser.role === "teacher" ? "teachers" : newUser.role === "student" ? "students" : "admins");
    
  } catch (error: any) {
    toast.error(
      <div>
        <p className="font-semibold">Creation Failed</p>
        <p>{error.message}</p>
      </div>,
      { duration: 10000 }
    );
    console.error("User creation error:", error);
  } finally {
    setCreatingUser(false);
  }
};

  if (user?.role !== "admin") {
    return (
      <div className="container mx-auto py-8">
      <Alert variant="destructive" className="border-2 border-red-600/20 bg-red-50">
        <AlertCircle className="h-4 w-4 text-red-600" />
        <AlertTitle className="text-red-800">Accès refusé</AlertTitle>
        <AlertDescription className="text-red-700">
          Vous n'avez pas les autorisations nécessaires pour accéder à cette page.
        </AlertDescription>
      </Alert>
    </div>
  );
}

  const students = users.filter(u => u.role === "student");
  const teachers = users.filter(u => u.role === "teacher");
  const admins = users.filter(u => u.role === "admin");

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold text-[#2a5086] mb-8">Tableau de bord administratif</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border-2 border-[#2a5086]/20 shadow-sm">
          <CardHeader className="bg-[#2a5086]/10 border-b-2 border-[#2a5086]/20 p-4">
            <CardTitle className="text-[#2a5086] text-lg">Étudiants</CardTitle>
            <CardDescription className="text-[#2a5086]/80">Total des inscrits</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <span className="text-3xl font-bold text-[#259056]">{students.length}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-2 border-[#2a5086]/20 shadow-sm">
        <CardHeader className="bg-[#2a5086]/10 border-b-2 border-[#2a5086]/20 p-4">
            <CardTitle  className="text-[#2a5086] text-lg">Professeur</CardTitle>
            <CardDescription  className="text-[#2a5086]/80">Total des professeur</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <span className="text-3xl font-bold text-[#259056]">{teachers.length}</span>
            </div>
          </CardContent >
        </Card>
        
        <Card className="border-2 border-[#2a5086]/20 shadow-sm">
          <CardHeader className="bg-[#2a5086]/10 border-b-2 border-[#2a5086]/20 p-4">
            <CardTitle  className="text-[#2a5086] text-lg">Administrateurs</CardTitle>
            <CardDescription  className="text-[#2a5086]/80">Total des admins</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <span className="text-3xl font-bold text-[#259056]">{admins.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="students" className="w-full">
      <TabsList className="grid grid-cols-3 w-full max-w-2xl mb-8 bg-[#2a5086]/10 border-2 border-[#2a5086]/20 rounded-xl gap-1 p-1">
          <TabsTrigger value="students" className="data-[state=active]:bg-[#2a5086] data-[state=active]:text-white rounded-lg transition-colors" onClick={() => setActiveTab("students")}>Étudiants</TabsTrigger>
          <TabsTrigger value="teachers" className="data-[state=active]:bg-[#2a5086] data-[state=active]:text-white rounded-lg transition-colors" onClick={() => setActiveTab("teachers")}>Professeur</TabsTrigger>
          <TabsTrigger value="admins" className="data-[state=active]:bg-[#2a5086] data-[state=active]:text-white rounded-lg transition-colors" onClick={() => setActiveTab("admins")}>Admins</TabsTrigger>
        </TabsList>
        
        <TabsContent value="students">
          <UserTable 
            users={students} 
            loading={loading} 
            role="student"
            onEdit={handleEditClick}
            onDelete={handleDeleteClick}
          />
        </TabsContent>
        
        <TabsContent value="teachers">
          <UserTable 
            users={teachers} 
            loading={loading} 
            role="teacher"
            onEdit={handleEditClick}
            onDelete={handleDeleteClick}
          />
        </TabsContent>
        
        <TabsContent value="admins">
          <UserTable 
            users={admins} 
            loading={loading} 
            role="admin"
            onEdit={handleEditClick}
            onDelete={handleDeleteClick}
          />
        </TabsContent>
      </Tabs>
      
      {/* Create User Dialog */}
      <Dialog>
        <DialogTrigger asChild>
        <Button className="bg-[#2a5086] hover:bg-[#259056] text-white font-medium">
            <UserPlus className="mr-2 h-4 w-4" />
            Ajouter un utilisateur
          </Button>
        </DialogTrigger>
        <DialogContent className="border-2 border-[#2a5086]/20 rounded-xl max-w-md">
          <DialogHeader className="border-b-2 border-[#2a5086]/10 pb-4">
            <DialogTitle className="text-[#2a5086]">Nouvel utilisateur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName"  className="text-[#2a5086]">Prénom</Label>
                <Input
                  id="firstName"
                  value={newUser.firstName}
                  className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
                  onChange={(e) => setNewUser({...newUser, firstName: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-[#2a5086]">Nom</Label>
                <Input
                  id="lastName"
                  value={newUser.lastName}
                  className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
                  onChange={(e) => setNewUser({...newUser, lastName: e.target.value})}
                />
              </div>
            </div>
            
            <div className="space-y-2" >
              <Label htmlFor="role" className="text-[#2a5086]">Role</Label>
              <Select
                value={newUser.role}
                onValueChange={(value) => {
                  setNewUser({
                    ...newUser,
                    role: value,
                    departments: [],
                    filieres: [],
                    modules: [],
                    current_department_id: "",
                    current_filiere_id: ""
                  });
                  setFilieres([]);
                  setModules([]);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Étudiant</SelectItem>
                  <SelectItem value="teacher">Professeur</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {newUser.role === "student" && (
              <>
                 <div className="space-y-2">
      <Label htmlFor="cne" className="text-[#2a5086]">CNE</Label>
      <Input
        id="cne"
        className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
        value={newUser.cne}
        onChange={(e) => setNewUser({...newUser, cne: e.target.value})}
        placeholder="Enter student CNE"
      />
    </div>
                
                <div className="space-y-2">
                  <Label htmlFor="birthDate" className="text-[#2a5086]">Date de naissance</Label>
                  <Input
                    id="birthDate"
                    className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
                    type="date"
                    value={newUser.birthDate}
                    onChange={(e) => setNewUser({...newUser, birthDate: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label  className="text-[#2a5086]">Départment</Label>
                  <Select
                    onValueChange={(value) => {
                      setNewUser({...newUser, current_department_id: value});
                      fetchFilieres(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selectionner department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map(dept => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label  className="text-[#2a5086]">Filière</Label>
                  <Select
                    disabled={!newUser.current_department_id}
                    onValueChange={(value) => setNewUser({...newUser, current_filiere_id: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selectionner filière" />
                    </SelectTrigger>
                    <SelectContent>
                      {filieres.map(filiere => (
                        <SelectItem key={filiere.id} value={filiere.id}>
                          {filiere.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-[#2a5086]">Type de formation</Label>
                  <Select
                    onValueChange={(value) => setNewUser({...newUser, study_type: value})}
                    value={newUser.study_type}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select study type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="amenage">Temps aménagé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            {newUser.role === "teacher" && (
              <>
              <div className="space-y-2">
      <Label htmlFor="cin"  className="text-[#2a5086]">CIN</Label>
      <Input
        id="cin"
        value={newUser.cin}
        className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
        onChange={(e) => setNewUser({...newUser, cin: e.target.value})}
        placeholder="Enter teacher CIN"
      />
    </div>
                {/* Department Selection */}
    <div className="space-y-2">
      <Label>Départments</Label>
      <Select
        onValueChange={(value) => {
          if (!newUser.departments.includes(value)) {
            const updatedDepartments = [...newUser.departments, value];
            setNewUser({
              ...newUser,
              departments: updatedDepartments
            });
            // Fetch filieres for all selected departments
            fetchFilieresForDepartments(updatedDepartments);
          }
        }}
                  >
                     <SelectTrigger>
          <SelectValue placeholder="Selectionner department(s)" />
        </SelectTrigger>
        <SelectContent>
          {departments.map(dept => (
            <SelectItem 
              key={dept.id} 
              value={dept.id}
              disabled={newUser.departments.includes(dept.id)}
            >
              {dept.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
                  {/* Selected Departments */}
      <div className="flex flex-wrap gap-2 mt-2">
        {newUser.departments.map(deptId => {
          const dept = departments.find(d => d.id === deptId);
          return (
            <div key={deptId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {dept?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  // Remove department and its dependent filieres/modules
                  const updatedDepartments = newUser.departments.filter(id => id !== deptId);
                  const updatedFilieres = newUser.filieres.filter(filiereId => {
                    const filiere = filieres.find(f => f.id === filiereId);
                    return filiere?.department_id !== deptId;
                  });
                  const updatedModules = newUser.modules.filter(moduleId => {
                    const module = modules.find(m => m.id === moduleId);
                    const filiere = filieres.find(f => f.id === module?.filiere_id);
                    return filiere?.department_id !== deptId;
                  });
                  
                  setNewUser({
                    ...newUser,
                    departments: updatedDepartments,
                    filieres: updatedFilieres,
                    modules: updatedModules
                  });
                  
                  if (updatedDepartments.length > 0) {
                    fetchFilieresForDepartments(updatedDepartments);
                  } else {
                    setFilieres([]);
                  }
                }}
              />
            </div>
          );
        })}
      </div>
    </div>

                 {/* Filiere Selection */}
    <div className="space-y-2" >
      <Label  className="text-[#2a5086]">Filières</Label>
      <Select
        disabled={newUser.departments.length === 0}
        onValueChange={(value) => {
          if (!newUser.filieres.includes(value)) {
            const updatedFilieres = [...newUser.filieres, value];
            setNewUser({
              ...newUser,
              filieres: updatedFilieres
            });
            // Fetch modules for newly selected filiere
            fetchModules(updatedFilieres);
          }
        }}
      >
                     <SelectTrigger>
          <SelectValue placeholder="Selectionner filière(s)" />
        </SelectTrigger>
        <SelectContent>
          {filieres
            .filter(f => newUser.departments.includes(f.department_id))
            .filter(f => !newUser.filieres.includes(f.id))
            .map(filiere => (
              <SelectItem key={filiere.id} value={filiere.id}>
                {filiere.name}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
                 {/* Selected Filieres */}
      <div className="flex flex-wrap gap-2 mt-2">
        {newUser.filieres.map(filiereId => {
          const filiere = filieres.find(f => f.id === filiereId);
          const filiereModules = modules.filter(m => m.filiere_id === filiereId);
          return (
            <div key={filiereId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {filiere?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  // Remove filiere and its dependent modules
                  const updatedFilieres = newUser.filieres.filter(id => id !== filiereId);
                  const updatedModules = newUser.modules.filter(moduleId => {
                  //const module = modules.find(m => m.id === moduleId);
                    //return module?.filiere_id !== filiereId;
                  });
                  
                  setNewUser({
                    ...newUser,
                    filieres: newUser.filieres.filter(id => id !== filiereId),
                    modules: newUser.modules.filter(moduleId => {
                      const module = modules.find(m => m.id === moduleId);
                      return module?.filiere_id !== filiereId;
                    })
                  });
                }}
              />
            </div>
          );
        })}
      </div>
    </div>


                {/* Module Selection */}
    <div className="space-y-2">
      <Label  className="text-[#2a5086]">Modules</Label>
      <Select
        disabled={newUser.filieres.length === 0}
        onValueChange={(value) => {
          if (!newUser.modules.includes(value)) {
            setNewUser({
              ...newUser,
              modules: [...newUser.modules, value]
            });
          }
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Selectionner module(s)" />
        </SelectTrigger>
        <SelectContent>
          {modules
            .filter(m => newUser.filieres.includes(m.filiere_id))
            .filter(m => !newUser.modules.includes(m.id))
            .map(module => (
              <SelectItem key={module.id} value={module.id}>
                {module.name}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      
      {/* Selected Modules */}
      <div className="flex flex-wrap gap-2 mt-2">
        {newUser.modules.map(moduleId => {
          const module = modules.find(m => m.id === moduleId);
          const filiere = filieres.find(f => f.id === module?.filiere_id);
          return (
            <div key={moduleId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {filiere?.name}: {module?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  setNewUser({
                    ...newUser,
                    modules: newUser.modules.filter(id => id !== moduleId)
                  });
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  </>
)}
            
            <Button 
              onClick={handleCreateUser}
              disabled={creatingUser}
              className="w-full bg-[#2a5086] hover:bg-[#259056] h-12 text-white font-medium"
            >
              {creatingUser ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
               Créer un utilisateur
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
<DialogContent className="border-2 border-[#2a5086]/20 rounded-xl max-w-md">
<DialogHeader className="border-b-2 border-[#2a5086]/10 pb-4">
<DialogTitle className="text-[#2a5086]">Modifier l'utilisateur</DialogTitle>
    </DialogHeader>
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-[#2a5086]">Prénom</Label>
          <Input
            value={editUser.firstName}
            className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
            onChange={(e) => setEditUser({...editUser, firstName: e.target.value})}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-[#2a5086]">Nom</Label>
          <Input
            value={editUser.lastName}
            className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
            onChange={(e) => setEditUser({...editUser, lastName: e.target.value})}
          />
        </div>
      </div>
      
      {currentEditUser?.role === "student" && (
        <>
<div className="space-y-2">
      <Label className="text-[#2a5086]">Date de Naissance</Label>
      <Input
        type="date"
        className="border-2 border-[#2a5086]/20 focus:border-[#2a5086] focus:ring-[#2a5086]/20"
        value={editUser.birth_date || ""}
        onChange={(e) => setEditUser({...editUser, birth_date: e.target.value})}
      />
    </div>
          <div className="space-y-2">
            <Label className="text-[#2a5086]">Départment</Label>
           <Select
  value={editUser.current_department_id}
  onValueChange={(value) => setEditUser({...editUser, current_department_id: value})}
>
  <SelectTrigger>
    <SelectValue placeholder={currentEditUser?.current_department || "Selectiooner department"} />
  </SelectTrigger>
  <SelectContent>
    {departments.map(dept => (
      <SelectItem key={dept.id} value={dept.id}>
        {dept.name}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[#2a5086]">Filière</Label>
            <Select
              disabled={!editUser.current_department_id}
              value={editUser.current_filiere_id}
              onValueChange={(value) => setEditUser({...editUser, current_filiere_id: value})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selectionner filiere" />
              </SelectTrigger>
              <SelectContent>
                {filieres.map(filiere => (
                  <SelectItem key={filiere.id} value={filiere.id}>
                    {filiere.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-[#2a5086]">Type de Formation</Label>
            <Select
              value={editUser.study_type}
              onValueChange={(value) => setEditUser({...editUser, study_type: value})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select study type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="amenage">Temps aménagé</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      )}

{currentEditUser?.role === "teacher" && (
  <>
    <div className="space-y-2">
      <Label className="text-[#2a5086]">Départments</Label>
      <Select
        onValueChange={(value) => {
          if (!editUser.departments.includes(value)) {
            setEditUser({
              ...editUser,
              departments: [...editUser.departments, value]
            });
            fetchFilieres(value);
          }
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Selectionner department" />
        </SelectTrigger>
        <SelectContent>
          {departments.map(dept => (
            <SelectItem 
              key={dept.id} 
              value={dept.id}
              disabled={editUser.departments.includes(dept.id)}
            >
              {dept.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2 mt-2">
        {editUser.departments.map(deptId => {
          const dept = departments.find(d => d.id === deptId);
          return (
            <div key={deptId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {dept?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  setEditUser({
                    ...editUser,
                    departments: editUser.departments.filter(id => id !== deptId),
                    filieres: editUser.filieres.filter(fId => {
                      const filiere = filieres.find(f => f.id === fId);
                      return filiere?.department_id !== deptId;
                    }),
                    modules: editUser.modules.filter(mId => {
                      const module = modules.find(m => m.id === mId);
                      const filiere = filieres.find(f => f.id === module?.filiere_id);
                      return filiere?.department_id !== deptId;
                    })
                  });
                }}
              />
            </div>
          );
        })}
      </div>
    </div>

    <div className="space-y-2">
      <Label>Filières</Label>
      <Select
        disabled={editUser.departments.length === 0}
        onValueChange={(value) => {
          if (!editUser.filieres.includes(value)) {
            setEditUser({
              ...editUser,
              filieres: [...editUser.filieres, value]
            });
            fetchModules([value]);
          }
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Selectionner filiere" />
        </SelectTrigger>
        <SelectContent>
          {filieres
            .filter(f => editUser.departments.includes(f.department_id))
            .filter(f => !editUser.filieres.includes(f.id))
            .map(filiere => (
              <SelectItem key={filiere.id} value={filiere.id}>
                {filiere.name}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2 mt-2">
        {editUser.filieres.map(filiereId => {
          const filiere = filieres.find(f => f.id === filiereId);
          return (
            <div key={filiereId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {filiere?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  setEditUser({
                    ...editUser,
                    filieres: editUser.filieres.filter(id => id !== filiereId),
                    modules: editUser.modules.filter(mId => {
                      const module = modules.find(m => m.id === mId);
                      return module?.filiere_id !== filiereId;
                    })
                  });
                }}
              />
            </div>
          );
        })}
      </div>
    </div>

    <div className="space-y-2">
      <Label>Modules</Label>
      <Select
        disabled={editUser.filieres.length === 0}
        onValueChange={(value) => {
          if (!editUser.modules.includes(value)) {
            setEditUser({
              ...editUser,
              modules: [...editUser.modules, value]
            });
          }
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Selectionner module" />
        </SelectTrigger>
        <SelectContent>
          {modules
            .filter(m => editUser.filieres.includes(m.filiere_id))
            .filter(m => !editUser.modules.includes(m.id))
            .map(module => (
              <SelectItem key={module.id} value={module.id}>
                {module.name}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-2 mt-2">
        {editUser.modules.map(moduleId => {
          const module = modules.find(m => m.id === moduleId);
          const filiere = filieres.find(f => f.id === module?.filiere_id);
          return (
            <div key={moduleId} className="px-2 py-1 bg-gray-100 rounded-md text-sm flex items-center">
              {filiere?.name}: {module?.name}
              <X 
                size={14} 
                className="ml-2 cursor-pointer text-red-500"
                onClick={() => {
                  setEditUser({
                    ...editUser,
                    modules: editUser.modules.filter(id => id !== moduleId)
                  });
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  </>
)}
    </div>
    <DialogFooter>
      <Button variant="outline" 
      className="border-2 border-[#2a5086]/20 text-[#2a5086] hover:bg-[#259056]/10"
      onClick={() => setEditDialogOpen(false)}>
        Annuler
      </Button>
      <Button onClick={handleUpdateUser} className="bg-[#2a5086] hover:bg-red-700 text-white"
      >
        Enregistrer les Modifications
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="border-2 border-[#2a5086]/20 rounded-xl max-w-md">
          <DialogHeader className="border-b-2 border-[#2a5086]/10 pb-4">
            <DialogTitle className="text-[#2a5086]">Confirmer la suppression</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-[#2a5086]">
            Êtes-vous sûr de vouloir supprimer cet utilisateur ?
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              className="border-2 border-[#2a5086]/20 text-[#2a5086] hover:bg-[#259056]/10"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Annuler
            </Button>
            <Button 
              variant="destructive" 
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={confirmDelete}
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};


const UserTable: React.FC<{
  users: User[],
  loading: boolean,
  role: string,
  onEdit: (user: User) => void,
  onDelete: (userId: string) => void
}> = ({ users, loading, role, onEdit, onDelete }) => {
  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const getColumns = () => {
    switch (role) {
      case "student":
        return ["Nom Complet", "Email", "CNE", "Date de Naissance", "Départment", "Filière", "Type de Formation", "Actions"];
      case "teacher":
        return ["Nom Complet", "Email", "Départments", "Filières", "Modules", "Actions"];
      case "admin":
        return ["Nom Complet", "Email", "Actions"];
      default:
        return [];
    }
  };

  const formatList = (items: string[] | null | undefined, maxItems = 2) => {
    if (!items || items.length === 0) return "-";
    if (items.length <= maxItems) return items.join(", ");
    return `${items.slice(0, maxItems).join(", ")} +${items.length - maxItems} more`;
  };

  return (
    <Card className="border-2 border-[#2a5086]/20 shadow-sm">
      <CardHeader className=" bg-[#2a5086]/10 border-b-2 border-[#2a5086]/20 p-4">
        <CardTitle className=" text-[#2a5086]">{role.charAt(0).toUpperCase() + role.slice(1)}s</CardTitle>
        <CardDescription className="text-[#2a5086]/80" >Gérer les  {role} du system</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
        <TableHeader className=" bg-[#2a5086]/10">
        <TableRow className="hover:bg-transparent">
              {getColumns().map((column) => (
                <TableHead key={column}>{column}                   
</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody  >
            {users.length > 0 ? (
              users.map((user) => (
                <TableRow key={user.id} >
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  
                  {role === "student" && (
                    <>
                      <TableCell>{user.cne || "-"}</TableCell>
                      <TableCell>{user.birth_date || "-"}</TableCell>
                      <TableCell>{user.current_department || "-"}</TableCell>
                      <TableCell>{user.current_filiere || "-"}</TableCell>
                      <TableCell>
                        {user.study_type === "normal" ? "Normal" : "Temps aménagé"}
                      </TableCell>
                    </>
                  )}
                  
                  {role === "teacher" && (
                    <>
                      <TableCell>{formatList(user.departments)}</TableCell>
                      <TableCell>{formatList(user.filieres)}</TableCell>
                      <TableCell>{formatList(user.modules)}</TableCell>
                    </>
                  )}
                  
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(user)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-red-500"
                          onClick={() => onDelete(user.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={getColumns().length} className="h-24 text-center">
                  No {role}s found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default AdminPage;