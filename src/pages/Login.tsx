"use client";

import type React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../hooks/use-toast";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast({
        title: "Validation Error",
        description: "Please enter both email and password.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const success = await login(email, password);
      if (success) {
        navigate("/", { replace: true });
      }
    } catch {
      toast({
        title: "Login Failed",
        description: "Invalid email or password.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4
      bg-[radial-gradient(circle_at_top,_#ffe4e6,_transparent_60%),linear-gradient(180deg,#fff7ed,#ffffff)] "
    >
      <Card
        className="w-full max-w-md rounded-2xl border border-red-400
        bg-white shadow-[0_20px_50px_rgba(225,29,72,0.15)]"
      >
        {/* Header */}
        <CardHeader className="text-center space-y-3">
          {/* Logo */}
          <div className="mx-auto flex items-center justify-center">
            <div
              className="h-20 w-20 rounded-full
              bg-red-600
              flex items-center justify-center shadow-lg"
            >
              <img
                src="/restaurant-logo.png"
                alt="FoodzoAI"
                className="h-12 w-12 object-contain"
              />
            </div>
          </div>

          <CardTitle className="text-3xl font-extrabold tracking-tight text-red-600">
            Foodzo<span className="text-red-600">AI</span>
          </CardTitle>

          <CardDescription className="text-gray-500">
            Sign in to your account to continue
          </CardDescription>
        </CardHeader>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-5">
            {/* Email */}
            <div className="space-y-1">
              <Label>User Name</Label>
              <div className="relative">
                <User
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <Input
                  placeholder="Enter Your User Name"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="h-12 pl-10 focus-visible:ring-rose-500 border-red-400"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <Label>Password</Label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter Your Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-12 pl-10 pr-10 focus-visible:ring-rose-500 border-red-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2
                    text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Options */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-600 cursor-pointer">
                <input type="checkbox" className="accent-rose-500" />
                Remember me
              </label>

              <Link
                to="/forgot-password"
                className="text-rose-600 hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>
          </CardContent>

          {/* Footer */}
          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl bg-red-600
                
                hover:bg-red-700 text-white font-semibold
                shadow-lg hover:shadow-xl
                transition-all active:scale-[0.98]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            <p className="text-xs text-gray-400 text-center">
              🔒 Secure POS authentication
            </p>

            <p className="text-sm text-gray-500 text-center">
              Don’t have an account?{" "}
              <span className="text-rose-600 font-medium">
                Contact Administrator
              </span>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default Login;
