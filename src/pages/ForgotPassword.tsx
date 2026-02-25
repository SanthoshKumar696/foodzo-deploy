"use client";

import type React from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ChefHat, Mail, ArrowLeft, CheckCircle } from "lucide-react";

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailSent, setIsEmailSent] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setIsEmailSent(true);
      toast({
        title: "Reset link sent",
        description: "Check your email for password reset instructions",
      });
    }, 2000);
  };

  const handleBackToLogin = () => {
    navigate("/login");
  };

  if (isEmailSent) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <Card className="border-2 border-green-100 shadow-2xl">
            <CardHeader className="space-y-4 text-center bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-t-lg">
              <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg">
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold">
                  Email Sent!
                </CardTitle>
                <CardDescription className="text-green-100">
                  Check your inbox for reset instructions
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6 text-center">
              <div className="space-y-4">
                <p className="text-gray-600">
                  We've sent password reset instructions to:
                </p>
                <p className="font-semibold text-gray-900 bg-gray-100 p-3 rounded-lg">
                  {email}
                </p>
                <p className="text-sm text-gray-500">
                  Didn't receive the email? Check your spam folder or try a
                  different email address.
                </p>
              </div>

              <div className="space-y-3">
                <Button
                  onClick={handleBackToLogin}
                  className="w-full bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 text-white font-semibold py-2 px-4 rounded-lg shadow-lg transform transition-all duration-200 hover:scale-105"
                >
                  Back to Login
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsEmailSent(false)}
                  className="w-full border-gray-300 hover:bg-gray-50"
                >
                  Try Different Email
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-yellow-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="border-2 border-red-100 shadow-2xl">
          <CardHeader className="space-y-4 text-center bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-t-lg">
            <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg">
              <ChefHat className="h-8 w-8 text-red-500" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold">
                Reset Password
              </CardTitle>
              <CardDescription className="text-red-100">
                Enter your email to receive reset instructions
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-700 font-medium">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    id="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 border-red-200 focus:border-red-500 focus:ring-red-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-red-500 to-yellow-500 hover:from-red-600 hover:to-yellow-600 text-white font-semibold py-2 px-4 rounded-lg shadow-lg transform transition-all duration-200 hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>

            <div className="text-center">
              <Link
                to="/login"
                className="inline-flex items-center text-sm font-medium text-red-600 hover:text-red-500 transition-colors"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Login
              </Link>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">
                <strong>Note:</strong> If you don't receive an email within a
                few minutes, please check your spam folder or contact support.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPassword;
