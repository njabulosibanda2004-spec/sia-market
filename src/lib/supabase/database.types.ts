export type AppRole = "customer" | "company" | "landlord" | "driver";
export type UserRole = AppRole | "admin";
export type PostType = "product" | "property" | "driver" | "service";
export type PaymentStatus = "pending" | "approved" | "rejected";
export type PaymentMethod = "paynow" | "ecocash";
export type PaymentType = "listing_boost" | "premium_landlord";

export type Profile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  premium_until: string | null;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  title: string;
  price: number;
  location: string;
  description: string;
  image_url: string | null;
  type: PostType;
  owner_id: string;
  is_boosted: boolean;
  boost_expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  user_id: string;
  amount: number;
  status: PaymentStatus;
  method: PaymentMethod;
  payment_type: PaymentType;
  post_id: string | null;
  payment_reference: string | null;
  processed_by: string | null;
  processed_at: string | null;
  created_at: string;
};

export type PostInput = Pick<
  Post,
  "title" | "price" | "location" | "description" | "image_url" | "type" | "owner_id"
>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          name: string;
          email: string;
          role?: UserRole;
          phone?: string | null;
          premium_until?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          email?: string;
          role?: UserRole;
          phone?: string | null;
          premium_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      posts: {
        Row: Post;
        Insert: {
          id?: string;
          title: string;
          price: number;
          location: string;
          description: string;
          image_url?: string | null;
          type: PostType;
          owner_id?: string;
          is_boosted?: boolean;
          boost_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          price?: number;
          location?: string;
          description?: string;
          image_url?: string | null;
          type?: PostType;
          owner_id?: string;
          is_boosted?: boolean;
          boost_expires_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: Payment;
        Insert: {
          id?: string;
          user_id?: string;
          amount: number;
          status?: PaymentStatus;
          method: PaymentMethod;
          payment_type: PaymentType;
          post_id?: string | null;
          payment_reference?: string | null;
          processed_by?: string | null;
          processed_at?: string | null;
          created_at?: string;
        };
        Update: {
          amount?: number;
          status?: PaymentStatus;
          method?: PaymentMethod;
          payment_type?: PaymentType;
          post_id?: string | null;
          payment_reference?: string | null;
          processed_by?: string | null;
          processed_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      app_role: UserRole;
      post_type: PostType;
      payment_status: PaymentStatus;
      payment_method: PaymentMethod;
      payment_type: PaymentType;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
