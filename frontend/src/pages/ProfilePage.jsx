import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Navigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/components/AuthContext";
import { getUserProfile, saveUserProfile } from "@/lib/profileService";
import { Loader2, User, Mail, Building, GraduationCap, Save, Camera, LogOut, Github, Linkedin, Twitter, Globe, ArrowLeft, Settings, ShieldCheck, Share2 } from "lucide-react";
import { toast } from "sonner";
import { DEPARTMENTS } from "@/data/academicConstants";

const EMPTY_FORM = {
  full_name: "",
  department: "",
  year: "",
  bio: "",
  github_url: "",
  linkedin_url: "",
  twitter_url: "",
  website_url: "",
  skills: "",
};

const SOCIAL_FIELDS = [
  { key: "github_url", id: "github", label: "GitHub", formLabel: "GitHub Profile", icon: Github, iconCls: "text-foreground", linkCls: "text-foreground hover:border-primary/40 hover:text-primary", placeholder: "https://github.com/username" },
  { key: "linkedin_url", id: "linkedin", label: "LinkedIn", formLabel: "LinkedIn Profile", icon: Linkedin, iconCls: "text-[#0A66C2]", linkCls: "text-[#0A66C2] hover:border-[#0A66C2]/40", placeholder: "https://linkedin.com/in/username" },
  { key: "twitter_url", id: "twitter", label: "Twitter/X", formLabel: "Twitter / X Profile", icon: Twitter, iconCls: "text-foreground", linkCls: "text-foreground hover:border-primary/40 hover:text-primary", placeholder: "https://x.com/username" },
  { key: "website_url", id: "website", label: "Portfolio", formLabel: "Portfolio / Website", icon: Globe, iconCls: "text-primary", linkCls: "text-foreground hover:border-primary/40 hover:text-primary", placeholder: "https://yourportfolio.dev" },
];

const INPUT_CLS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
const LABEL_CLS = "leading-none flex items-center gap-1.5 text-xs font-semibold";
const formatUrl = (url) => (!url ? "" : /^https?:\/\//.test(url) ? url : `https://${url}`);

const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const isOwnProfile = !userId || (user && userId === user.id);
  const targetUserId = userId || user?.id || "";

  const [activeTab, setActiveTab] = useState("preview"); // "edit" | "preview"
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: profile, isLoading: isProfileLoading, refetch: refetchProfile } = useQuery({
    queryKey: ["user-profile", targetUserId],
    queryFn: () => (targetUserId ? getUserProfile(targetUserId) : null),
    enabled: !!targetUserId,
  });

  useEffect(() => {
    if (!profile || !isOwnProfile) return;
    setForm({
      full_name: profile.full_name || "",
      department: profile.department || "",
      year: profile.year ? String(profile.year) : "",
      bio: profile.bio || "",
      github_url: profile.github_url || "",
      linkedin_url: profile.linkedin_url || "",
      twitter_url: profile.twitter_url || "",
      website_url: profile.website_url || "",
      skills: profile.skills?.join(", ") || "",
    });
  }, [profile, isOwnProfile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      return toast.error("Please select a PNG, JPG, or WEBP image");
    }
    if (file.size > 2 * 1024 * 1024) {
      return toast.error("Image must be under 2MB");
    }
    setUploadingAvatar(true);
    try {
      const uploadRes = await api.upload.uploadFile(file, "avatars");
      await saveUserProfile(user.id, { avatar_url: `${uploadRes.url}?t=${Date.now()}` });
      await queryClient.invalidateQueries({ queryKey: ["user-profile", user.id] });
      await refetchProfile();
      toast.success("Avatar image updated!");
    } catch {
      toast.error("Could not complete avatar upload");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const skills = form.skills.split(",").map((s) => s.trim()).filter(Boolean);
      return saveUserProfile(user.id, {
        full_name: form.full_name.trim(),
        department: form.department || null,
        year: form.year ? Number(form.year) : null,
        bio: form.bio.trim() || null,
        github_url: form.github_url.trim() || null,
        linkedin_url: form.linkedin_url.trim() || null,
        twitter_url: form.twitter_url.trim() || null,
        website_url: form.website_url.trim() || null,
        skills,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-profile", user?.id] });
      refetchProfile();
      toast.success("Profile & social links saved successfully!");
      setActiveTab("preview");
    },
    onError: () => toast.error("Failed to update profile"),
  });

  const handleShareProfile = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(`${window.location.origin}/profile/${targetUserId}`);
    toast.success("Profile link copied to clipboard!");
  };

  if (authLoading || isProfileLoading) {
    return (
      <div className="container py-20 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Loading profile information...</p>
      </div>
    );
  }
  if (!userId && !user) return <Navigate to="/login" replace />;

  const renderPublicCard = (data) => {
    const initials = data.full_name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "AS";
    const activeLinks = SOCIAL_FIELDS.filter((s) => Boolean(data[s.key]));

    return (
      <div className="rounded-lg border bg-card text-card-foreground shadow-card overflow-hidden border-border/80">
        <div className="h-24 sm:h-32 bg-hero-gradient relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent)]" />
          <div className="absolute top-3 right-3">
            <button
              type="button"
              onClick={handleShareProfile}
              className="inline-flex items-center justify-center rounded-md font-medium transition-colors px-3 h-8 text-xs bg-card/80 backdrop-blur text-foreground hover:bg-card gap-1.5 shadow-xs"
            >
              <Share2 className="h-3.5 w-3.5" /> Share Profile
            </button>
          </div>
        </div>

        <div className="pt-0 relative px-4 sm:px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-4">
            <div className="relative flex shrink-0 overflow-hidden rounded-full h-24 w-24 sm:h-28 sm:w-28 border-4 border-background shadow-md">
              {data.avatar_url ? (
                <img src={data.avatar_url} alt={data.full_name || "Avatar"} width={112} height={112} loading="lazy" decoding="async" className="aspect-square h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
                  {initials}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {data.department && (
                <span className="inline-flex items-center rounded-full border px-2.5 font-semibold text-xs bg-primary/5 text-primary border-primary/20 py-1">
                  <Building className="h-3.5 w-3.5 mr-1" /> {data.department}
                </span>
              )}
              {data.year && (
                <span className="inline-flex items-center rounded-full bg-secondary text-secondary-foreground px-2.5 font-semibold text-xs py-1">
                  <GraduationCap className="h-3.5 w-3.5 mr-1" /> Year {data.year}
                </span>
              )}
              <span className="rounded-full px-2.5 font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs py-1 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Student
              </span>
            </div>
          </div>

          <div className="space-y-2 mb-5">
            <h2 className="text-2xl sm:text-3xl font-semibold font-display text-foreground">{data.full_name || "Student Member"}</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed max-w-2xl">
              {data.bio || "No bio added yet. Student at Amrita Sai Institute of Science & Technology."}
            </p>
          </div>

          <div className="pt-3 border-t flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Connect:</span>
            {activeLinks.length > 0 ? (
              activeLinks.map(({ key, label, icon: Icon, linkCls }) => (
                <a
                  key={key}
                  href={formatUrl(data[key])}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border bg-card text-xs font-medium transition-colors shadow-2xs ${linkCls}`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </a>
              ))
            ) : (
              <span className="text-xs text-muted-foreground italic">No social profile links provided yet.</span>
            )}
          </div>

          {data.skills?.length > 0 && (
            <div className="mt-4 pt-3 border-t">
              <span className="text-xs font-semibold text-muted-foreground block mb-2">Skills & Tech Stack:</span>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((skill) => (
                  <span key={skill} className="inline-flex items-center rounded-full text-secondary-foreground text-xs py-0.5 px-2 font-normal bg-muted">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!isOwnProfile) {
    if (!profile) {
      return (
        <div className="container max-w-3xl py-12 text-center space-y-4">
          <User className="h-12 w-12 text-muted-foreground mx-auto" />
          <h2 className="text-xl font-semibold font-display">Student Profile Not Found</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            This student has not completed their public profile or the user identifier is invalid.
          </p>
          <button type="button" onClick={() => navigate("/")} className="inline-flex items-center justify-center rounded-md font-medium border border-input bg-background hover:bg-accent h-9 px-3 gap-1.5 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </button>
        </div>
      );
    }
    return (
      <div className="container max-w-3xl py-8">
        <div className="mb-4">
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center justify-center rounded-md font-medium hover:bg-accent text-xs gap-1.5 text-muted-foreground hover:text-foreground h-8 px-2.5">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        </div>
        {renderPublicCard(profile)}
      </div>
    );
  }

  const previewData = profile || {
    ...form,
    user_id: user?.id || "",
    full_name: form.full_name || user?.user_metadata?.full_name || "Student",
    department: form.department || null,
    year: form.year ? Number(form.year) : null,
    avatar_url: null,
    skills: [],
  };

  return (
    <div className="container max-w-3xl py-8">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">{activeTab === "preview" ? "Public Profile" : "Settings"}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {activeTab === "preview"
              ? "This is your public student profile visible to other Amrita Sai students."
              : "Update your details, bio, and social profile links visible to other students."}
          </p>
        </div>
        {activeTab === "preview" ? (
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className="inline-flex items-center justify-center rounded-md border border-input h-9 w-9 shrink-0 bg-card shadow-2xs hover:bg-primary hover:text-primary-foreground transition-colors"
            title="Settings"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className="inline-flex items-center justify-center rounded-md font-medium border border-input bg-background hover:bg-accent px-3 gap-1.5 text-xs h-9 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Profile
          </button>
        )}
      </div>

      {activeTab === "preview" ? (
        renderPublicCard(previewData)
      ) : (
        <div className="rounded-lg border bg-card text-card-foreground shadow-card border-border/80">
          <div className="p-6 pb-4 flex items-center gap-4">
            <div className="relative group">
              <div className="relative flex shrink-0 overflow-hidden rounded-full h-20 w-20 border-2 border-primary/20">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt={form.full_name || "Avatar"} width={80} height={80} loading="lazy" decoding="async" className="aspect-square h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                    {form.full_name.charAt(0).toUpperCase() || "U"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="absolute inset-0 flex items-center justify-center rounded-full bg-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Upload profile photo"
              >
                {uploadingAvatar ? <Loader2 className="h-5 w-5 animate-spin text-background" /> : <Camera className="h-5 w-5 text-background" />}
              </button>
              <input ref={fileInputRef} type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarUpload} />
            </div>

            <div>
              <h3 className="tracking-tight text-xl font-semibold">{form.full_name || "Student"}</h3>
              <p className="text-muted-foreground flex items-center gap-1.5 text-xs mt-0.5">
                <Mail className="h-3.5 w-3.5" /> {user?.email}
              </p>
              <button type="button" onClick={() => fileInputRef.current?.click()} className="text-xs text-primary hover:underline font-medium mt-1 inline-flex items-center gap-1">
                <Camera className="h-3 w-3" /> Change Photo
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6 pt-2">
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Academic & Basic Info</h3>

              <div className="space-y-2">
                <label htmlFor="fullName" className={LABEL_CLS}><User className="h-3.5 w-3.5 text-muted-foreground" /> Full Name</label>
                <input id="fullName" className={INPUT_CLS} value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} placeholder="e.g. Rahul Varma" maxLength={100} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={LABEL_CLS}><Building className="h-3.5 w-3.5 text-muted-foreground" /> Department / Branch</label>
                  <select value={form.department} onChange={(e) => setField("department", e.target.value)} className={INPUT_CLS}>
                    <option value="">Select department</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className={LABEL_CLS}><GraduationCap className="h-3.5 w-3.5 text-muted-foreground" /> Year of Study</label>
                  <select value={form.year} onChange={(e) => setField("year", e.target.value)} className={INPUT_CLS}>
                    <option value="">Select year</option>
                    {[1, 2, 3, 4].map((y) => <option key={y} value={String(y)}>Year {y}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="bio" className="leading-none text-xs font-semibold">Bio / About Me</label>
                  <span className="text-[11px] text-muted-foreground">{form.bio.length}/300</span>
                </div>
                <textarea
                  id="bio"
                  rows={3}
                  maxLength={300}
                  value={form.bio}
                  onChange={(e) => setField("bio", e.target.value)}
                  placeholder="Write a brief intro about yourself, your career focus, tech stack, or campus achievements..."
                  className={`${INPUT_CLS} h-auto min-h-[80px] text-xs`}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="skills" className={LABEL_CLS}>Skills & Tech Stack (comma separated)</label>
                <input id="skills" className={INPUT_CLS} value={form.skills} onChange={(e) => setField("skills", e.target.value)} placeholder="e.g. Java, Python, React, Spring Boot, DSA, Machine Learning" />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Social & Portfolio Links</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">These links will be clickable by other students viewing your profile.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SOCIAL_FIELDS.map(({ key, id, formLabel, icon: Icon, iconCls, placeholder }) => (
                  <div key={key} className="space-y-1.5">
                    <label htmlFor={id} className={LABEL_CLS}><Icon className={`h-3.5 w-3.5 ${iconCls}`} /> {formLabel}</label>
                    <input id={id} value={form[key]} onChange={(e) => setField(key, e.target.value)} placeholder={placeholder} className={`${INPUT_CLS} text-xs`} />
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 rounded-md text-sm h-10 px-4 py-2 w-full bg-hero-gradient text-primary-foreground hover:opacity-90 font-semibold disabled:opacity-50"
                onClick={() => updateProfileMutation.mutate()}
                disabled={updateProfileMutation.isPending || !form.full_name.trim()}
              >
                {updateProfileMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Profile Changes
              </button>

              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium border bg-background h-10 px-4 py-2 w-full border-destructive/30 text-destructive hover:bg-destructive/10 gap-2"
                onClick={async () => {
                  await signOut();
                  toast.success("Signed out successfully");
                }}
              >
                <LogOut className="h-4 w-4" /> Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
