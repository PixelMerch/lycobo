ALTER TABLE "billing_credit_entries" DROP CONSTRAINT "billing_entries_kind_amount";--> statement-breakpoint
ALTER TABLE "billing_credit_entries" ADD COLUMN "prompt_charge_id" uuid;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_id" uuid;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_provider" text;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_account" text;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_approval" text;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_transaction" text;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "charge_closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD COLUMN "recover_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "prompt_optimizations" ADD CONSTRAINT "prompt_optimizations_charge_id_unique" UNIQUE("charge_id");--> statement-breakpoint
ALTER TABLE "billing_credit_entries" ADD CONSTRAINT "billing_credit_entries_prompt_charge_id_prompt_optimizations_charge_id_fk" FOREIGN KEY ("prompt_charge_id") REFERENCES "public"."prompt_optimizations"("charge_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "prompt_optimizations_recovery_idx" ON "prompt_optimizations" USING btree ("charge_provider","recover_at") WHERE "prompt_optimizations"."recover_at" is not null;--> statement-breakpoint
ALTER TABLE "billing_credit_entries" ADD CONSTRAINT "billing_entries_prompt_kind" UNIQUE("prompt_charge_id","kind");--> statement-breakpoint
ALTER TABLE "billing_credit_entries" ADD CONSTRAINT "billing_entries_kind_amount" CHECK (("billing_credit_entries"."kind"='consume' and "billing_credit_entries"."amount"<0 and num_nonnulls("billing_credit_entries"."item_id", "billing_credit_entries"."prompt_charge_id")=1 and "billing_credit_entries"."order_id" is null)
      or ("billing_credit_entries"."kind"='refund' and "billing_credit_entries"."amount">0 and num_nonnulls("billing_credit_entries"."item_id", "billing_credit_entries"."prompt_charge_id")=1 and "billing_credit_entries"."order_id" is null)
      or ("billing_credit_entries"."kind"='recharge' and "billing_credit_entries"."amount">0 and "billing_credit_entries"."order_id" is not null and "billing_credit_entries"."item_id" is null and "billing_credit_entries"."prompt_charge_id" is null));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.lycobo_prompt_optimization(p_operation text, p_args jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  org uuid := (p_args->>'organizationId')::uuid;
  actor uuid := (p_args->>'userId')::uuid;
  request_key uuid := (p_args->>'key')::uuid;
  entry_key text;
  wallet uuid;
  credits integer;
  attempt public.prompt_optimizations%ROWTYPE;
BEGIN
  PERFORM 1 FROM public.organization_members WHERE organization_id=org AND user_id=actor FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;

  INSERT INTO public.organization_wallets(organization_id) VALUES(org) ON CONFLICT (organization_id) DO NOTHING;
  SELECT id, balance INTO wallet, credits FROM public.organization_wallets
    WHERE organization_id=org FOR UPDATE;
  IF wallet IS NULL THEN RAISE EXCEPTION 'INSUFFICIENT_CREDITS'; END IF;

  IF p_operation = 'begin' THEN
    FOR attempt IN
      UPDATE public.prompt_optimizations SET status='failed'
      WHERE organization_id=org AND user_id=actor AND status='running'
        AND created_at < now() - interval '2 minutes'
      RETURNING *
    LOOP
      -- 外部扣费由购买钱包按原交易恢复；绝不能退到共享钱包。
      IF attempt.charge_id IS NOT NULL THEN CONTINUE; END IF;
      credits := credits + 1;
      UPDATE public.organization_wallets SET balance=credits, updated_at=now() WHERE id=wallet;
      INSERT INTO public.wallet_entries(wallet_id,event_key,kind,amount,balance_after,user_id)
        VALUES(wallet,'prompt-optimize:'||actor||':'||attempt.key||':refund','refund',1,credits,actor);
    END LOOP;
  END IF;

  SELECT * INTO attempt FROM public.prompt_optimizations
    WHERE organization_id=org AND user_id=actor AND key=request_key FOR UPDATE;
  entry_key := 'prompt-optimize:'||actor||':'||request_key;
  IF p_operation = 'begin' THEN
    IF FOUND THEN
      IF attempt.input_hash IS DISTINCT FROM p_args->>'inputHash' THEN
        RAISE EXCEPTION 'IDEMPOTENCY_CONFLICT';
      END IF;
      IF attempt.status='failed' AND attempt.charge_id IS NOT NULL AND attempt.charge_closed_at IS NULL THEN
        RETURN jsonb_build_object('status','running');
      END IF;
      RETURN jsonb_build_object('status', attempt.status, 'result', attempt.result);
    END IF;
    IF EXISTS (SELECT 1 FROM public.prompt_optimizations WHERE organization_id=org
      AND user_id=actor AND status='running') OR
      (SELECT count(*) FROM public.prompt_optimizations WHERE organization_id=org
        AND user_id=actor AND created_at > now() - interval '1 minute') >= 3
    THEN RETURN jsonb_build_object('status', 'busy'); END IF;
    -- Return normally so an earlier expired reservation refund can commit.
    IF credits < 1 THEN
      IF p_args->>'approval' IS NULL THEN RETURN jsonb_build_object('status','insufficient'); END IF;
      -- 只允许当前成员已绑定的购买账户；请求与扣费意图同时落库。
      INSERT INTO public.prompt_optimizations(organization_id,user_id,key,input_hash,
        charge_id,charge_provider,charge_account,charge_approval,recover_at)
        SELECT org,actor,request_key,p_args->>'inputHash',gen_random_uuid(),c.provider,c.account_id,
          p_args->>'approval',now()+interval '2 minutes'
        FROM public.billing_customers c WHERE c.user_id=actor AND c.provider=p_args->>'provider'
          AND c.account_id=p_args->>'accountId' RETURNING * INTO attempt;
      IF NOT FOUND THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
      RETURN jsonb_build_object('status','started','chargeId',attempt.charge_id);
    END IF;
    INSERT INTO public.prompt_optimizations(organization_id,user_id,key,input_hash)
      VALUES(org,actor,request_key,p_args->>'inputHash');
    UPDATE public.organization_wallets SET balance=credits-1, updated_at=now() WHERE id=wallet;
    INSERT INTO public.wallet_entries(wallet_id,event_key,kind,amount,balance_after,user_id)
      VALUES(wallet,entry_key,'consume',-1,credits-1,actor);
    RETURN jsonb_build_object('status', 'started');
  END IF;

  IF p_operation <> 'finish' OR attempt.key IS NULL THEN RAISE EXCEPTION 'STATE_CONFLICT'; END IF;
  IF attempt.charge_id IS NOT NULL AND attempt.status <> 'ready' THEN
    IF attempt.status='failed' OR p_args->>'result' IS NULL THEN
      UPDATE public.prompt_optimizations SET status='failed' WHERE charge_id=attempt.charge_id;
      RETURN jsonb_build_object('status','failed','chargeId',attempt.charge_id);
    END IF;
    IF attempt.charge_transaction IS NULL THEN RAISE EXCEPTION 'STATE_CONFLICT'; END IF;
  END IF;
  IF attempt.status <> 'running' THEN
    RETURN jsonb_build_object('status', attempt.status, 'result', attempt.result);
  END IF;
  IF p_args->>'result' IS NULL THEN
    UPDATE public.prompt_optimizations SET status='failed'
      WHERE organization_id=org AND user_id=actor AND key=request_key;
    UPDATE public.organization_wallets SET balance=credits+1, updated_at=now() WHERE id=wallet;
    INSERT INTO public.wallet_entries(wallet_id,event_key,kind,amount,balance_after,user_id)
      VALUES(wallet,entry_key||':refund','refund',1,credits+1,actor);
    RETURN jsonb_build_object('status', 'failed');
  END IF;
  UPDATE public.prompt_optimizations SET status='ready', result=p_args->>'result', recover_at=NULL
    WHERE organization_id=org AND user_id=actor AND key=request_key;
  RETURN jsonb_build_object('status', 'ready', 'result', p_args->>'result');
END;
$$;
