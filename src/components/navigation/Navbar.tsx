import React, { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, User, ChevronDown, Settings } from "lucide-react";
import { toast } from "sonner";
import estsLogo from "@/assets/ests-logo.png"; // Assurez-vous d'importer le logo

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { name: "Accueil", path: "/" },
    { name: "Inscriptions", path: "/inscriptions" },
    { name: "Scolarité et examens", path: "/scolarite" },
    { name: "Outils pédagogiques", path: "/outils-pedagogiques" },
    { name: "Outils collaboratifs", path: "/outils-collaboratifs" },
    { name: "Assistance", path: "/assistance" },
  ];

  const handleLogout = () => {
    logout();
    toast.success("Déconnexion réussie");
    setShowDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="bg-white shadow-lg border-b-2 border-[#2a5086]/10">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between py-3">
          {/* Logo ESTS */}
          <div className="flex items-center space-x-3">
            <img 
              src={estsLogo} 
              alt="ESTS Logo" 
              className="h-14 w-auto"
            />
          </div>

          {/* Section utilisateur */}
          <div className="flex items-center space-x-4">
            {user && (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center text-[#2a5086] hover:bg-[#259056]/10 rounded-lg px-4 py-2 transition-all"
                >
                  <User size={24} className="mr-3 mb-4" />
                  <div className="text-left">
                    <p className="font-medium">{user.name}</p>
                    <span className="text-xs px-2 py-1 rounded-full bg-[#2a5086] text-white">
                      {user.role === "student" ? "Étudiant" : 
                       user.role === "teacher" ? "Enseignant" : "Admin"}
                    </span>
                  </div>
                  <ChevronDown size={16} className="ml-2" />
                </button>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border-2 border-[#2a5086]/20">
                    <Link
                      to="/mon-espace"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center px-4 py-3 text-[#2a5086] hover:bg-[#259056]/10"
                    >
                      <Settings size={18} className="mr-3" />
                      Mon espace
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center px-4 py-3 text-[#2a5086] hover:bg-[#259056]/10 rounded-b-xl"
                    >
                      <LogOut size={18} className="mr-3" />
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Barre de navigation */}
      <div className="bg-[#2a5086]">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex space-x-2">
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={`px-4 py-3 text-white font-medium hover:bg-[#259056] transition-colors ${
                  location.pathname === item.path 
                    ? "bg-[#259056] border-b-4 border-white" 
                    : ""
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
};

export default Navbar;