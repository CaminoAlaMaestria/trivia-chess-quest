import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

export interface CreatorState {
  loading: boolean;
  email: string | null;
  isCreator: boolean;
}

export function useCreator(): CreatorState {
  const [state, setState] = useState<CreatorState>({
    loading: true,
    email: null,
    isCreator: false,
  });

  useEffect(() => {
    let active = true;

    async function refresh() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) {
        if (active) setState({ loading: false, email: null, isCreator: false });
        return;
      }
      const { data: ok } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "creator",
      });
      if (active) {
        setState({ loading: false, email: user.email ?? null, isCreator: ok === true });
      }
    }

    void refresh();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        void refresh();
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}

export async function signOut() {
  await supabase.auth.signOut();
}
