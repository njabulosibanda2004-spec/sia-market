"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, House, Package, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uploadPostImage } from "@/lib/supabase/media";
import type {
  AppRole,
  Payment,
  PaymentMethod,
  PaymentType,
  Post,
  Profile,
  PostType,
} from "@/lib/supabase/database.types";
import InstallAppButton from "./install-app-button";
import LogoutButton from "./logout-button";
import PostEditor, { type PostDraft } from "./post-editor";

const appNames: Record<AppRole, string> = {
  customer: "SIA Customer",
  company: "SIA Company",
  landlord: "SIA Landlord",
  driver: "SIA Driver",
};

const roleLabels: Record<AppRole, string> = {
  customer: "Customer",
  company: "Company",
  landlord: "Landlord",
  driver: "Driver",
};

const roleInitials: Record<AppRole, string> = {
  customer: "C",
  company: "S",
  landlord: "H",
  driver: "D",
};

const defaultPostType: Record<AppRole, PostType> = {
  customer: "product",
  company: "product",
  landlord: "property",
  driver: "driver",
};

function getPostIcon(role: AppRole) {
  if (role === "landlord") return <House size={18} aria-hidden="true" />;
  if (role === "driver") return <Truck size={18} aria-hidden="true" />;
  if (role === "company") return <Package size={18} aria-hidden="true" />;
  return <Building2 size={18} aria-hidden="true" />;
}

function PaymentRequestForm({
  userId,
  paymentType,
  postId,
  onSaved,
  onCancel,
}: {
  userId: string;
  paymentType: PaymentType;
  postId: string | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("paynow");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { error: insertError } = await createClient().from("payments").insert({
        user_id: userId,
        amount: Number(amount),
        method,
        payment_type: paymentType,
        post_id: postId,
        payment_reference: reference.trim() || null,
        status: "pending",
      });
      if (insertError) throw insertError;
      onSaved();
    } catch (requestError) {
      console.error("Could not save the payment request.", requestError);
      setError("Could not submit this request. Check the details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="payment-request-form" onSubmit={submit}>
      <label>
        Amount paid
        <input min="0.01" required step="0.01" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <label>
        Payment method
        <select
          value={method}
          onChange={(event) => setMethod(event.target.value === "ecocash" ? "ecocash" : "paynow")}
        >
          <option value="paynow">Paynow</option>
          <option value="ecocash">EcoCash</option>
        </select>
      </label>
      <label>
        Transaction reference (optional)
        <input maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} />
      </label>
      <p>Pay outside the app, then submit your reference. An Admin verifies the payment before activating it.</p>
      {error && <p className="role-error" role="alert">{error}</p>}
      <div className="listing-editor-actions">
        <button className="admin-logout-button" onClick={onCancel} type="button">Cancel</button>
        <button className="admin-login-submit" disabled={busy} type="submit">
          {busy ? "Submitting..." : "Submit for approval"}
        </button>
      </div>
    </form>
  );
}

export default function RoleDashboard({
  role,
  profile,
}: {
  role: AppRole;
  profile: Profile;
}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [paymentForm, setPaymentForm] = useState<{ type: PaymentType; postId: string | null } | null>(null);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const [postResult, paymentResult] = await Promise.all([
      supabase.from("posts").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("created_at", { ascending: false }),
    ]);
    if (postResult.error) throw postResult.error;
    if (paymentResult.error) throw paymentResult.error;
    setPosts(postResult.data);
    setPayments(paymentResult.data);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return;
        return refresh()
          .catch((loadError: unknown) => {
            console.error("Could not load SIA marketplace data.", loadError);
            if (active) setError("Could not load marketplace data. Please refresh and try again.");
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  async function savePost(draft: PostDraft, image: File | null) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const imageUrl = image ? await uploadPostImage(supabase, profile.id, image) : draft.image_url;
      const values = { ...draft, image_url: imageUrl, owner_id: profile.id };
      const result = editingPost
        ? await supabase.from("posts").update(values).eq("id", editingPost.id).eq("owner_id", profile.id)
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
      const { error: deleteError } = await createClient()
        .from("posts")
        .delete()
        .eq("id", post.id)
        .eq("owner_id", profile.id);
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

  async function paymentSubmitted() {
    setPaymentForm(null);
    setNotice("Payment request submitted. An Admin will review it.");
    await refresh();
  }

  return (
    <main className={`app-shell role-shell role-${role}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">{roleInitials[role]}</div>
          <strong>{appNames[role].toUpperCase()}</strong>
        </div>
        <nav>
          <Link className="role-home-link" href="/download">
            <Building2 size={18} aria-hidden="true" />
            <span>All apps</span>
          </Link>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{profile.name.slice(0, 2).toUpperCase()}</div>
          <div><b>{profile.name}</b><small>{roleLabels[role]} account</small></div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p>Welcome, {profile.name}</p>
            <h1>{appNames[role]}</h1>
          </div>
          <div className="role-top-actions">
            <InstallAppButton appName={appNames[role]} />
            <LogoutButton redirectTo={`/${role}/login`} />
          </div>
        </header>

        <div className="role-view">
          {error && <p className="role-error" role="alert">{error}</p>}
          {notice && <p className="admin-success-message" role="status">{notice}</p>}

          <section className="marketplace-section">
            <header className="data-panel-heading">
              <span>{getPostIcon(role)}</span>
              <div><h2>Marketplace posts</h2><small>Public listings from SIA MARKET</small></div>
            </header>
            {loading ? (
              <p className="empty-state">Loading posts...</p>
            ) : posts.length === 0 ? (
              <p className="empty-state">No posts yet. Add the first listing below.</p>
            ) : (
              <div className="marketplace-post-grid">
                {posts.map((post) => (
                  <article className="marketplace-post-card" key={post.id}>
                    {post.image_url && <Image alt="" height={400} loading="lazy" src={post.image_url} unoptimized width={600} />}
                    <div className="marketplace-post-body">
                      <span className={`admin-role-badge role-${post.type}`}>{post.type}</span>
                      <h3>{post.title}</h3>
                      <strong>{post.price.toFixed(2)}</strong>
                      {post.location && <small>{post.location}</small>}
                      {post.description && <p>{post.description}</p>}
                      {post.is_boosted && post.boost_expires_at && (
                        <small>Boosted until {new Date(post.boost_expires_at).toLocaleDateString()}</small>
                      )}
                    </div>
                    <div className="marketplace-post-actions">
                      {post.owner_id === profile.id && (
                        <>
                          <button className="admin-logout-button" disabled={busy} onClick={() => setEditingPost(post)} type="button">Edit</button>
                          <button className="admin-delete-button" disabled={busy} onClick={() => void deletePost(post)} type="button">Delete</button>
                          <button className="admin-logout-button" disabled={busy} onClick={() => setPaymentForm({ type: "listing_boost", postId: post.id })} type="button">
                            Boost listing
                          </button>
                        </>
                      )}
                    </div>
                    {paymentForm?.postId === post.id && (
                      <PaymentRequestForm
                        userId={profile.id}
                        paymentType="listing_boost"
                        postId={post.id}
                        onSaved={() => void paymentSubmitted()}
                        onCancel={() => setPaymentForm(null)}
                      />
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="dashboard-work-grid">
            <section className="admin-dashboard-section">
              <h2>{editingPost ? "Edit post" : "Create a post"}</h2>
              <p>Create a listing in your own account. Only you and Admin can edit or remove it.</p>
              <PostEditor
                key={editingPost?.id ?? "new-post"}
                initialPost={editingPost ?? undefined}
                defaultType={defaultPostType[role]}
                busy={busy}
                onSave={savePost}
                onCancel={editingPost ? () => setEditingPost(null) : undefined}
              />
            </section>

            <section className="admin-dashboard-section">
              <div className="admin-users-heading">
                <div>
                  <h2>Your payment requests</h2>
                  <p>{payments.length} requests</p>
                </div>
                {role === "landlord" && (
                  <button className="admin-logout-button" onClick={() => setPaymentForm({ type: "premium_landlord", postId: null })} type="button">
                    Request Premium
                  </button>
                )}
              </div>
              {role === "landlord" && profile.premium_until && (
                <p className="premium-status">
                  Premium is active until {new Date(profile.premium_until).toLocaleDateString()}.
                </p>
              )}
              {paymentForm?.type === "premium_landlord" && (
                <PaymentRequestForm
                  userId={profile.id}
                  paymentType="premium_landlord"
                  postId={null}
                  onSaved={() => void paymentSubmitted()}
                  onCancel={() => setPaymentForm(null)}
                />
              )}
              {payments.length === 0 ? (
                <p className="empty-state">No payment requests yet.</p>
              ) : (
                <ul className="payment-list">
                  {payments.map((payment) => (
                    <li key={payment.id}>
                      <div>
                        <strong>{payment.payment_type === "listing_boost" ? "Listing boost" : "Premium Landlord"}</strong>
                        <small>{payment.method === "paynow" ? "Paynow" : "EcoCash"} · {payment.payment_reference || "No reference"} · {new Date(payment.created_at).toLocaleDateString()}</small>
                      </div>
                      <span className={`payment-status status-${payment.status}`}>{payment.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </section>

          <p className="data-privacy-note">
            Your account and payment requests are protected by Supabase Auth and Row Level Security.
          </p>
        </div>
      </section>
    </main>
  );
}
