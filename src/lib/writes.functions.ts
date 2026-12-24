import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

async function assertCreator(context: {
  supabase: SupabaseClient<Database>;
  userId: string;
}) {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "creator",
  });
  if (data !== true) throw new Response("Forbidden", { status: 403 });
}



export const createClubFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { createClubServer } = await import("./writes.server");
    return createClubServer(data);
  });

export const submitScoreFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { submitScoreServer } = await import("./writes.server");
    return submitScoreServer(data);
  });

export const createPackFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { createPackServer } = await import("./writes.server");
    return createPackServer(data);
  });

export const uploadBackgroundFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { uploadBackgroundServer } = await import("./writes.server");
    return uploadBackgroundServer(data);
  });

export const signBackgroundFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { signBackgroundServer } = await import("./writes.server");
    return signBackgroundServer(data);
  });

export const updatePackFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { requestIsCreator } = await import("./auth.server");
    const { updatePackServer } = await import("./writes.server");
    return updatePackServer(data, await requestIsCreator());
  });

export const deletePackFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { requestIsCreator } = await import("./auth.server");
    const { deletePackServer } = await import("./writes.server");
    return deletePackServer(data, await requestIsCreator());
  });

export const recordPackAnswerFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { recordPackAnswerServer } = await import("./writes.server");
    return recordPackAnswerServer(data);
  });

export const saveTriviaQuestionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data, context }) => {
    await assertCreator(context);
    const { saveTriviaQuestionServer } = await import("./writes.server");
    return saveTriviaQuestionServer(data);
  });

export const deleteTriviaQuestionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data, context }) => {
    await assertCreator(context);
    const { deleteTriviaQuestionServer } = await import("./writes.server");
    return deleteTriviaQuestionServer(data);
  });


export const createRoomFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { createRoomServer } = await import("./writes.server");
    return createRoomServer(data);
  });

export const listPublicRoomsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listPublicRoomsServer } = await import("./writes.server");
  return listPublicRoomsServer();
});

export const getRoomFn = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { getRoomServer } = await import("./writes.server");
    return getRoomServer(data);
  });

export const listRoomPlayersFn = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { listRoomPlayersServer } = await import("./writes.server");
    return listRoomPlayersServer(data);
  });

export const joinRoomFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { joinRoomServer } = await import("./writes.server");
    return joinRoomServer(data);
  });

export const startRoomFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { startRoomServer } = await import("./writes.server");
    return startRoomServer(data);
  });

export const submitRoomResultFn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => input as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { submitRoomResultServer } = await import("./writes.server");
    return submitRoomResultServer(data);
  });

export const listClubsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { listClubsServer } = await import("./writes.server");
  return listClubsServer();
});

export const listScoresFn = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => (input ?? {}) as Record<string, unknown>)
  .handler(async ({ data }) => {
    const { listScoresServer } = await import("./writes.server");
    return listScoresServer(data);
  });
