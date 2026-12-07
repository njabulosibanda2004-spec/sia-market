"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { uploadPostImage } from "@/lib/supabase/media";
import type { Payment, Post, Profile, UserRole } from "@/lib/supabase/database.types";
import LogoutButton from "../logout-button";
import PostEditor, { type PostDraft } from "../post-editor";
import SupabaseSetupNotice from "../supabase-setup-notice";

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  customer: "Customer",
  company: "Company",
  landlord: "Landlord",
  driver: "Driver",
};

const rolePaths: Record<UserRole, string> = {
  admin: "/admin",
  customer: "/customer",
  company: "/company",
  landlord: "/landlord",
  driver: "/driver",
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [admin, setAdmin] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(configured);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingPost, setEditingPost] = useState<Post | null>(null);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const [profileResult, postResult, paymentResult] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("posts").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("created_at", { ascending: false }),
    ]);
    if (profileResult.error) throw profileResult.error;
    if (postResult.error) throw postResult.error;
    if (paymentResult.error) throw paymentResult.error;
    setProfiles(profileResult.data);
    setPosts(postResult.data);
    setPayments(paymentResult.data);
  }, []);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    void (async () => {
      const supabase = createClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) {
        if (isAuthSessionMissingError(userError)) {
          router.replace("/admin/login");
          return;
        }
        throw userError;
      }
      if (!user) {
        router.replace("/admin/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        router.replace("/admin/login");
        return;
      }
      if (profile.role !== "admin") {
        router.replace(rolePaths[profile.role]);
        return;
      }
      if (!active) return;
      setAdmin(profile);
      await refresh();
    })()
      .catch((loadError: unknown) => {
        console.error("Could not verify or load the Admin dashboard.", loadError);
        if (active) setError("Could not load the Admin dashboard. Please log in again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [configured, refresh, router]);

  async function savePost(draft: PostDraft, image: File | null) {
    if (!admin) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const values = {
        ...draft,
        image_url: image
          ? await uploadPostImage(supabase, admin.id, image)
          : draft.image_url,
        owner_id: editingPost?.owner_id ?? admin.id,
      };
      const result = editingPost
        ? await supabase.from("posts").update(values).eq("id", editingPost.id)
        : await supabase.from("posts").insert(values);
      if (result.error) throw result.error;
      setEditingPost(null);
      setNotice(editingPost ? "Post updated." : "Post added.");
      await refresh();
    } catch (saveError) {
      console.error("Could not save this post.", saveError);
      setError(saveError instanceof Error ? saveError.message : "Could not save this post.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(post: Post) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error: deleteError } = await createClient().from("posts").delete().eq("id", post.id);
      if (deleteError) throw deleteError;
      setNotice("Post deleted.");
      await refresh();
    } catch (deleteError) {
      console.error("Could not delete this post.", deleteError);
      setError("Could not delete this post. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function reviewPayment(payment: Payment, status: "approved" | "rejected") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error: updateError } = await createClient()
        .from("payments")
        .update({ status })
        .eq("id", payment.id)
        .eq("status", "pending");
      if (updateError) throw updateError;
      setNotice(status === "approved" ? "Payment approved." : "Payment rejected.");
      await refresh();
    } catch (reviewError) {
      console.error("Could not review this payment request.", reviewError);
      setError("Could not update the payment request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!configured) return <SupabaseSetupNotice />;
  if (loading) return <main className="app-loading">Checking Admin access...</main>;
  if (!admin) {
    return (
      <main className="app-loading">
        {error || "Admin access is required."}
        <button className="admin-logout-button" onClick={() => router.replace("/admin/login")} type="button">Return to Admin login</button>
      </main>
    );
  }

  return (
    <main className="admin-dashboard-page">
      <header className="admin-dashboard-header">
        <div><p>Welcome, {admin.name}</p><h1>SIA MARKET Admin</h1></div>
        <LogoutButton redirectTo="/admin/login" />
      </header>
      <div className="admin-dashboard-content">
        {error && <p className="admin-login-error" role="alert">{error}</p>}
        {notice && <p className="admin-success-message" role="status">{notice}</p>}

        <section className="admin-dashboard-section">
          <div className="admin-users-heading">
            <div><h2>Marketplace posts</h2><p>{posts.length} public posts</p></div>
            <button
              className="admin-logout-button"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                void refresh()
                  .catch((refreshError: unknown) => {
                    console.error("Could not refresh Admin data.", refreshError);
                    setError("Could not refresh dashboard data.");
                  })
                  .finally(() => setBusy(false));
              }}
              type="button"
            >
              Refresh
            </button>
          </div>
          <div className="admin-post-grid">
            {posts.map((post) => (
              <article className="admin-post-card" key={post.id}>
                {post.image_url && <Image alt="" height={400} loading="lazy" src={post.image_url} unoptimized width={600} />}
                <div className="admin-post-body">
                  <span className={`admin-role-badge role-${post.type}`}>{post.type}</span>
                  <h3>{post.title}</h3>
                  <p>{post.price.toFixed(2)} · {post.location || "No location"}</p>
                  <small>Owner: {profiles.find((profile) => profile.id === post.owner_id)?.name ?? "Unknown"}</small>
                </div>
                <div className="marketplace-post-actions">
                  <button className="admin-logout-button" disabled={busy} onClick={() => setEditingPost(post)} type="button">Edit</button>
                  <button className="admin-delete-button" disabled={busy} onClick={() => void deletePost(post)} type="button">Delete</button>
                </div>
              </article>
            ))}
            {posts.length === 0 && <p className="admin-users-empty">No posts yet.</p>}
          </div>
        </section>

        <section className="admin-dashboard-section">
          <h2>{editingPost ? "Edit post" : "Add a post"}</h2>
          <PostEditor
            key={editingPost?.id ?? "new-admin-post"}
            initialPost={editingPost ?? undefined}
            defaultType="product"
            busy={busy}
            onSave={savePost}
            onCancel={editingPost ? () => setEditingPost(null) : undefined}
          />
        </section>

        <section className="admin-dashboard-section">
          <div className="admin-users-heading">
            <div><h2>Payment requests</h2><p>{payments.length} requests for Paynow / EcoCash verification</p></div>
          </div>
          {payments.length === 0 ? (
            <p className="admin-users-empty">No payment requests yet.</p>
          ) : (
            <div className="admin-payment-list">
              {payments.map((payment) => (
                <article className="admin-payment-card" key={payment.id}>
                  <div>
                    <span className={`payment-status status-${payment.status}`}>{payment.status}</span>
                    <strong>{payment.payment_type === "listing_boost" ? "Listing boost" : "Premium Landlord"}</strong>
                    <small>{profiles.find((profile) => profile.id === payment.user_id)?.email ?? "Unknown account"} · {payment.method === "paynow" ? "Paynow" : "EcoCash"}</small>
                    <small>Amount: {payment.amount.toFixed(2)} · Reference: {payment.payment_reference || "Not provided"}</small>
                    <small>{new Date(payment.created_at).toLocaleString()}</small>
                  </div>
                  {payment.status === "pending" && (
                    <div className="admin-payment-actions">
                      <button className="admin-login-submit" disabled={busy} onClick={() => void reviewPayment(payment, "approved")} type="button">Approve</button>
                      <button className="admin-delete-button" disabled={busy} onClick={() => void reviewPayment(payment, "rejected")} type="button">Reject</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-dashboard-section">
          <div className="admin-users-heading"><div><h2>All users</h2><p>{profiles.length} registered accounts</p></div></div>
          {profiles.length === 0 ? (
            <p className="admin-users-empty">No accounts found.</p>
          ) : (
            <div className="admin-user-list">
              {profiles.map((profile) => (
                <article className="admin-user-row" key={profile.id}>
                  <span className={`admin-role-badge role-${profile.role}`}>{roleLabels[profile.role]}</span>
                  <strong>{profile.name}</strong>
                  <span>{profile.email}</span>
                  {profile.phone && <span>{profile.phone}</span>}
                  <small>Joined {new Date(profile.created_at).toLocaleDateString()}</small>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
