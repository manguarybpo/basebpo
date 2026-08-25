export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15";
  };
  public: {
    Tables: {
      access_requests: {
        Row: {
          checklist: Json;
          created_at: string;
          documents: Json;
          email: string;
          id: string;
          name: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          role_requested: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          checklist?: Json;
          created_at?: string;
          documents?: Json;
          email: string;
          id?: string;
          name: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          role_requested?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          checklist?: Json;
          created_at?: string;
          documents?: Json;
          email?: string;
          id?: string;
          name?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          role_requested?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bank_accounts: {
        Row: {
          account: string;
          agency: string;
          bank_name: string;
          client_id: string;
          code: string;
          created_at: string;
          created_by: string | null;
          id: string;
          initial_balance: number;
          type: string;
          updated_at: string;
        };
        Insert: {
          account?: string;
          agency?: string;
          bank_name: string;
          client_id: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          initial_balance?: number;
          type?: string;
          updated_at?: string;
        };
        Update: {
          account?: string;
          agency?: string;
          bank_name?: string;
          client_id?: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          initial_balance?: number;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bank_accounts_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      boletos: {
        Row: {
          amount: number;
          bank: string;
          client_id: string;
          created_at: string;
          created_by: string | null;
          digitable: string;
          due: string | null;
          file: string | null;
          id: string;
          payee: string;
          property_name: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          amount?: number;
          bank?: string;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          digitable?: string;
          due?: string | null;
          file?: string | null;
          id?: string;
          payee: string;
          property_name?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          bank?: string;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          digitable?: string;
          due?: string | null;
          file?: string | null;
          id?: string;
          payee?: string;
          property_name?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "boletos_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          active: boolean;
          client_id: string;
          code: string;
          created_at: string;
          created_by: string | null;
          dre_line: string;
          group_name: string;
          id: string;
          name: string;
          parent: string;
          type: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          client_id: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          dre_line?: string;
          group_name?: string;
          id?: string;
          name: string;
          parent?: string;
          type?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          client_id?: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          dre_line?: string;
          group_name?: string;
          id?: string;
          name?: string;
          parent?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      client_access: {
        Row: {
          client_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        Insert: {
          client_id: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          client_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "client_access_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      clients: {
        Row: {
          active: boolean;
          balance: number;
          city: string;
          created_at: string;
          doc: string;
          due_today: number;
          health: string;
          id: string;
          kind: string;
          name: string;
          overdue: number;
          pending_recon: number;
          segment: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          balance?: number;
          city?: string;
          created_at?: string;
          doc?: string;
          due_today?: number;
          health?: string;
          id: string;
          kind?: string;
          name: string;
          overdue?: number;
          pending_recon?: number;
          segment?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          balance?: number;
          city?: string;
          created_at?: string;
          doc?: string;
          due_today?: number;
          health?: string;
          id?: string;
          kind?: string;
          name?: string;
          overdue?: number;
          pending_recon?: number;
          segment?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cost_centers: {
        Row: {
          active: boolean;
          client_id: string;
          code: string;
          created_at: string;
          created_by: string | null;
          criteria: string;
          hectares: number;
          id: string;
          kind: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          client_id: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          criteria?: string;
          hectares?: number;
          id?: string;
          kind?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          client_id?: string;
          code?: string;
          created_at?: string;
          created_by?: string | null;
          criteria?: string;
          hectares?: number;
          id?: string;
          kind?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cost_centers_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      documents: {
        Row: {
          arquivo: string;
          categoria: string;
          client_id: string;
          competencia: string;
          confianca: number;
          created_at: string;
          created_by: string | null;
          documento: string;
          emissor: string;
          enviado: boolean;
          id: string;
          linha_digitavel: string;
          resumo: string;
          tipo: string;
          updated_at: string;
          valor: number;
          vencimento: string | null;
        };
        Insert: {
          arquivo: string;
          categoria?: string;
          client_id: string;
          competencia?: string;
          confianca?: number;
          created_at?: string;
          created_by?: string | null;
          documento?: string;
          emissor?: string;
          enviado?: boolean;
          id?: string;
          linha_digitavel?: string;
          resumo?: string;
          tipo?: string;
          updated_at?: string;
          valor?: number;
          vencimento?: string | null;
        };
        Update: {
          arquivo?: string;
          categoria?: string;
          client_id?: string;
          competencia?: string;
          confianca?: number;
          created_at?: string;
          created_by?: string | null;
          documento?: string;
          emissor?: string;
          enviado?: boolean;
          id?: string;
          linha_digitavel?: string;
          resumo?: string;
          tipo?: string;
          updated_at?: string;
          valor?: number;
          vencimento?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "documents_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      financial_entries: {
        Row: {
          account_id: string | null;
          amount: number;
          attachment: string | null;
          category: string;
          client_id: string;
          cost_center: string;
          counterparty: string;
          created_at: string;
          created_by: string | null;
          description: string;
          due: string | null;
          id: string;
          installment: string | null;
          is_reconciled: boolean;
          receipts: Json;
          reconciled_account: string | null;
          reconciled_date: string | null;
          status: string;
          type: string;
          updated_at: string;
        };
        Insert: {
          account_id?: string | null;
          amount?: number;
          attachment?: string | null;
          category?: string;
          client_id: string;
          cost_center?: string;
          counterparty?: string;
          created_at?: string;
          created_by?: string | null;
          description: string;
          due?: string | null;
          id?: string;
          installment?: string | null;
          is_reconciled?: boolean;
          receipts?: Json;
          reconciled_account?: string | null;
          reconciled_date?: string | null;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Update: {
          account_id?: string | null;
          amount?: number;
          attachment?: string | null;
          category?: string;
          client_id?: string;
          cost_center?: string;
          counterparty?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          due?: string | null;
          id?: string;
          installment?: string | null;
          is_reconciled?: boolean;
          receipts?: Json;
          reconciled_account?: string | null;
          reconciled_date?: string | null;
          status?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financial_entries_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "bank_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financial_entries_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      governance_audit_logs: {
        Row: {
          action: string;
          actor_email: string;
          created_at: string;
          details: string;
          id: string;
          justification: string | null;
          target_email: string;
          valid_until: string | null;
        };
        Insert: {
          action: string;
          actor_email: string;
          created_at?: string;
          details?: string;
          id?: string;
          justification?: string | null;
          target_email: string;
          valid_until?: string | null;
        };
        Update: {
          action?: string;
          actor_email?: string;
          created_at?: string;
          details?: string;
          id?: string;
          justification?: string | null;
          target_email?: string;
          valid_until?: string | null;
        };
        Relationships: [];
      };
      inventory_items: {
        Row: {
          category: string;
          client_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          min_qty: number;
          name: string;
          qty: number;
          sku: string;
          unit: string;
          unit_cost: number;
          updated_at: string;
        };
        Insert: {
          category?: string;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          min_qty?: number;
          name: string;
          qty?: number;
          sku?: string;
          unit?: string;
          unit_cost?: number;
          updated_at?: string;
        };
        Update: {
          category?: string;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          min_qty?: number;
          name?: string;
          qty?: number;
          sku?: string;
          unit?: string;
          unit_cost?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_items_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      movable_assets: {
        Row: {
          acquisition_date: string;
          category: string;
          client_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          status: string;
          tag: string;
          updated_at: string;
          value: number;
        };
        Insert: {
          acquisition_date?: string;
          category?: string;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          status?: string;
          tag?: string;
          updated_at?: string;
          value?: number;
        };
        Update: {
          acquisition_date?: string;
          category?: string;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          status?: string;
          tag?: string;
          updated_at?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "movable_assets_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      obligations: {
        Row: {
          amount: number;
          category: string;
          client_approved_at: string | null;
          client_approved_by: string | null;
          client_id: string;
          competence: string;
          created_at: string;
          created_by: string | null;
          docs: Json;
          due: string;
          id: string;
          responsible: string;
          status: string;
          title: string;
          updated_at: string;
          visible_to_client: boolean;
        };
        Insert: {
          amount?: number;
          category?: string;
          client_approved_at?: string | null;
          client_approved_by?: string | null;
          client_id: string;
          competence?: string;
          created_at?: string;
          created_by?: string | null;
          docs?: Json;
          due: string;
          id?: string;
          responsible?: string;
          status?: string;
          title: string;
          updated_at?: string;
          visible_to_client?: boolean;
        };
        Update: {
          amount?: number;
          category?: string;
          client_approved_at?: string | null;
          client_approved_by?: string | null;
          client_id?: string;
          competence?: string;
          created_at?: string;
          created_by?: string | null;
          docs?: Json;
          due?: string;
          id?: string;
          responsible?: string;
          status?: string;
          title?: string;
          updated_at?: string;
          visible_to_client?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "obligations_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      parties: {
        Row: {
          active: boolean;
          address: Json;
          client_id: string;
          created_at: string;
          created_by: string | null;
          doc: string;
          email: string;
          id: string;
          ie: string;
          kind: string;
          name: string;
          note: string;
          phone: string;
          photo: string;
          role: string;
          trade_name: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          address?: Json;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          doc?: string;
          email?: string;
          id?: string;
          ie?: string;
          kind?: string;
          name: string;
          note?: string;
          phone?: string;
          photo?: string;
          role?: string;
          trade_name?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          address?: Json;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          doc?: string;
          email?: string;
          id?: string;
          ie?: string;
          kind?: string;
          name?: string;
          note?: string;
          phone?: string;
          photo?: string;
          role?: string;
          trade_name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parties_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      properties: {
        Row: {
          address: string;
          area: number;
          city: string;
          client_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          market_value: number;
          name: string;
          type: string;
          updated_at: string;
          usage: string;
        };
        Insert: {
          address?: string;
          area?: number;
          city?: string;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          market_value?: number;
          name: string;
          type?: string;
          updated_at?: string;
          usage?: string;
        };
        Update: {
          address?: string;
          area?: number;
          city?: string;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          market_value?: number;
          name?: string;
          type?: string;
          updated_at?: string;
          usage?: string;
        };
        Relationships: [
          {
            foreignKeyName: "properties_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      property_expenses: {
        Row: {
          amount: number;
          category: string;
          client_id: string;
          created_at: string;
          created_by: string | null;
          description: string;
          due_day: number;
          frequency: string;
          id: string;
          is_split: boolean;
          property_id: string;
          updated_at: string;
        };
        Insert: {
          amount?: number;
          category?: string;
          client_id: string;
          created_at?: string;
          created_by?: string | null;
          description: string;
          due_day?: number;
          frequency?: string;
          id?: string;
          is_split?: boolean;
          property_id: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          category?: string;
          client_id?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          due_day?: number;
          frequency?: string;
          id?: string;
          is_split?: boolean;
          property_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "property_expenses_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "property_expenses_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          client_id: string;
          column_id: string;
          created_at: string;
          created_by: string | null;
          due: string | null;
          id: string;
          owner: string;
          priority: string;
          tag: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          client_id: string;
          column_id?: string;
          created_at?: string;
          created_by?: string | null;
          due?: string | null;
          id?: string;
          owner?: string;
          priority?: string;
          tag?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          client_id?: string;
          column_id?: string;
          created_at?: string;
          created_by?: string | null;
          due?: string | null;
          id?: string;
          owner?: string;
          priority?: string;
          tag?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "clients";
            referencedColumns: ["id"];
          },
        ];
      };
      user_approvals: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          status: string;
          temp_expires_at: string | null;
          temp_reason: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          status?: string;
          temp_expires_at?: string | null;
          temp_reason?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          created_at?: string;
          status?: string;
          temp_expires_at?: string | null;
          temp_reason?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      am_i_master: { Args: never; Returns: boolean };
      list_governance_users: {
        Args: never;
        Returns: {
          email: string;
          full_name: string;
          is_master: boolean;
          role: Database["public"]["Enums"]["app_role"];
          status: string;
          temp_expires_at: string;
          temp_reason: string;
          user_id: string;
        }[];
      };
      set_user_approval: {
        Args: {
          _status: string;
          _temp_expires_at?: string;
          _temp_reason?: string;
          _user_id: string;
        };
        Returns: undefined;
      };
      set_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: "admin" | "bpo" | "cliente";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "bpo", "cliente"],
    },
  },
} as const;
