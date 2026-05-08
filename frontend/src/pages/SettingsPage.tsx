import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Cpu, Bell, FileText, Upload, Lock, FileSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { settingsSchema } from "@/lib/validators";
import { useAuthStore } from "@/stores/auth";
import { cn } from "@/lib/utils";

type SettingsValues = z.infer<typeof settingsSchema>;

export function SettingsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const form = useForm<SettingsValues>({ resolver: zodResolver(settingsSchema) });

  const [aiProvider, setAiProvider] = useState("moondream");

  useEffect(() => {
    if (user) {
      form.reset({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        company_name: user.company_name || "",
        password: ""
      });
    }
  }, [form, user]);

  const updateMutation = useMutation({
    mutationFn: (values: SettingsValues) => {
      const payload = { ...values };
      if (!payload.password) delete payload.password;
      return api.updateMe(payload);
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success("Settings saved");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save settings")
  });

  return (
    <div className="max-w-4xl space-y-8 pb-16 md:pb-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account, preferences, and AI configurations.</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Update your personal and company details.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit((values) => updateMutation.mutate(values))}>
              <div className="space-y-2">
                <Label>First name</Label>
                <Input {...form.register("first_name")} />
              </div>
              <div className="space-y-2">
                <Label>Last name</Label>
                <Input {...form.register("last_name")} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Company</Label>
                <Input placeholder="Your company name" {...form.register("company_name")} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>New password</Label>
                <Input type="password" autoComplete="new-password" placeholder="Leave blank to keep current" {...form.register("password")} />
              </div>
              <Button className="sm:col-span-2 mt-2 w-full sm:w-auto justify-center" type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-primary" />
              <CardTitle>AI Vision Provider</CardTitle>
            </div>
            <CardDescription>Select the AI model used for damage assessment.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                
                {/* Moondream */}
                <label className={cn("flex cursor-pointer flex-col rounded-lg border-2 p-4 relative transition-colors", aiProvider === "moondream" ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20" : "border-border hover:bg-secondary/50")}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-sm">Moondream</span>
                    {aiProvider === "moondream" ? (
                      <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" /> Active
                      </span>
                    ) : (
                      <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Free</span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground mb-4">Fastest. Best for basic extractions.</span>
                  <div className="mt-auto flex items-center gap-2">
                    <input type="radio" name="ai_provider" value="moondream" className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" checked={aiProvider === "moondream"} onChange={() => setAiProvider("moondream")} />
                    <span className="text-sm font-medium">{aiProvider === "moondream" ? "Selected" : "Select"}</span>
                  </div>
                </label>

                {/* Gemini Flash */}
                <label className={cn("flex cursor-pointer flex-col rounded-lg border-2 p-4 relative transition-colors", aiProvider === "gemini" ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20" : "border-border hover:bg-secondary/50")}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-sm">Gemini Flash</span>
                    {aiProvider === "gemini" ? (
                      <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" /> Active
                      </span>
                    ) : (
                      <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 px-2 py-0.5 rounded-full font-medium">Free</span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground mb-4">Good balance of speed and reasoning.</span>
                  <div className="mt-auto flex items-center gap-2">
                    <input type="radio" name="ai_provider" value="gemini" className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500" checked={aiProvider === "gemini"} onChange={() => setAiProvider("gemini")} />
                    <span className="text-sm font-medium">{aiProvider === "gemini" ? "Selected" : "Select"}</span>
                  </div>
                </label>

                {/* GPT-4o */}
                <label className={cn("flex cursor-not-allowed flex-col rounded-lg border-2 border-border p-4 relative opacity-75 bg-slate-50 dark:bg-slate-900/50")}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-semibold text-sm flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-muted-foreground" /> GPT-4o</span>
                  </div>
                  <span className="text-xs text-muted-foreground mb-4">Premium tier. Highest accuracy. <br/><span className="text-slate-500 font-medium">~$0.15 per claim</span></span>
                  <div className="mt-auto flex items-center gap-2">
                    <input type="radio" name="ai_provider" value="gpt4o" className="h-4 w-4" disabled />
                    <span className="text-sm font-medium text-muted-foreground">Requires Pro</span>
                  </div>
                </label>

              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 border">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Monthly Usage</span>
                <span className="text-sm font-mono text-muted-foreground">1,234 / 5,000 requests used</span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600" style={{ width: "24.68%" }} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle>Export Preferences</CardTitle>
            </div>
            <CardDescription>Customize the appearance of exported claims.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Include company letterhead</Label>
                <p className="text-sm text-muted-foreground">Appends your logo and company details to PDF exports.</p>
                <div className="pt-1">
                  <Dialog>
                    <DialogTrigger>
                      <button className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium flex items-center gap-1">
                        <FileSearch className="h-3.5 w-3.5" /> Preview sample PDF
                      </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[600px]">
                      <DialogHeader>
                        <DialogTitle>PDF Letterhead Preview</DialogTitle>
                        <DialogDescription>This is how your reports will appear.</DialogDescription>
                      </DialogHeader>
                      <div className="bg-slate-100 dark:bg-slate-800 p-8 rounded-md mt-4 border flex flex-col gap-4">
                        <div className="bg-white shadow-sm border p-6 min-h-[400px]">
                          <div className="border-b pb-4 mb-4 flex justify-between items-start">
                            <div className="h-10 w-32 bg-slate-200 rounded animate-pulse" />
                            <div className="text-right space-y-1">
                              <div className="h-3 w-24 bg-slate-200 rounded ml-auto" />
                              <div className="h-3 w-32 bg-slate-200 rounded ml-auto" />
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="h-6 w-48 bg-slate-200 rounded" />
                            <div className="h-4 w-full bg-slate-100 rounded" />
                            <div className="h-4 w-full bg-slate-100 rounded" />
                            <div className="h-4 w-3/4 bg-slate-100 rounded" />
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="space-y-2">
              <Label>Company Logo</Label>
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded border border-dashed flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-muted-foreground">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <p className="font-medium">Upload new logo</p>
                  <p className="text-muted-foreground text-xs">PNG or JPG, max 2MB</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label>PDF Template Style</Label>
              <select className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                <option value="standard">Standard (Default)</option>
                <option value="detailed">Detailed Analysis</option>
                <option value="summary">Summary Only</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle>Notification Settings</CardTitle>
            </div>
            <CardDescription>Manage how and when you receive updates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Email when AI processing completes</Label>
                <p className="text-sm text-muted-foreground">Receive an email when a claim is fully processed.</p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Email daily summary</Label>
                <p className="text-sm text-muted-foreground">Receive a daily digest of all completed claims.</p>
              </div>
              <Switch />
            </div>
            
            <div className="mt-4 pt-4 border-t">
              <p className="text-xs text-muted-foreground italic">
                Note: Email delivery is being configured. In-app notifications are active now.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
