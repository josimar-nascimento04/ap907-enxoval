"use client";

import { useRef, useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createModel, createOffer, previewLink, updateModel, updateOffer } from "@/app/actions";
import type { ProductModel, ProductOffer } from "@/lib/types";
import { parseMoney } from "@/lib/format";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input, Label, MoneyInput, Select, Textarea } from "@/components/ui/field";

const NEW = "__new__";

function norm(s: string | null | undefined) {
  return (s ?? "").toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]/g, "");
}

/** Procura um modelo já cadastrado que bata com a marca/modelo lidos do link. */
export function matchModel(models: ProductModel[], brand: string | null, model: string | null) {
  const nm = norm(model);
  const nb = norm(brand);
  if (nm) {
    const hit = models.find((m) => {
      const x = norm(m.model);
      return x && (x === nm || x.includes(nm) || nm.includes(x));
    });
    if (hit) return hit;
  }
  if (nb && !nm) {
    const sameBrand = models.filter((m) => norm(m.brand) === nb);
    if (sameBrand.length === 1) return sameBrand[0];
  }
  return null;
}

type OfferSheetProps = {
  open: boolean;
  onClose: () => void;
  productId: string;
  models: ProductModel[];
  offer?: ProductOffer;
  defaultModelId?: string | null;
};

export function OfferSheet(props: OfferSheetProps) {
  if (!props.open) return null;
  return <OfferSheetInner key={props.offer?.id ?? `new-${props.defaultModelId ?? ""}`} {...props} />;
}

function OfferSheetInner({ open, onClose, productId, models, offer, defaultModelId }: OfferSheetProps) {
  const [url, setUrl] = useState(offer?.product_url ?? "");
  const [store, setStore] = useState(offer?.store_name ?? "");
  const [price, setPrice] = useState(offer?.price != null ? offer.price.toFixed(2).replace(".", ",") : "");
  const [notes, setNotes] = useState(offer?.notes ?? "");
  const [modelChoice, setModelChoice] = useState(offer ? (offer.model_id ?? "") : (defaultModelId ?? ""));
  const [brand, setBrand] = useState("");
  const [modelName, setModelName] = useState("");
  const [reading, setReading] = useState(false);
  const [readInfo, setReadInfo] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const lastRead = useRef(offer?.product_url ?? "");

  async function read(target: string) {
    const u = target.trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(u) || u === lastRead.current) return;
    lastRead.current = u;
    setReading(true);
    setReadInfo(null);
    const res = await previewLink(u);
    setReading(false);
    if (!res.ok || !res.data) {
      setReadInfo(res.ok ? null : res.error);
      return;
    }
    const d = res.data;
    if (d.store) setStore(d.store);
    if (d.price != null) setPrice(d.price.toFixed(2).replace(".", ","));
    const found: string[] = [];
    if (d.brand || d.model) {
      const hit = matchModel(models, d.brand, d.model);
      if (hit) {
        setModelChoice(hit.id);
        found.push(`modelo ${[hit.brand, hit.model].filter(Boolean).join(" ")} (já cadastrado)`);
      } else {
        setModelChoice(NEW);
        setBrand(d.brand ?? "");
        setModelName(d.model ?? "");
        found.push([d.brand, d.model].filter(Boolean).join(" "));
      }
    }
    if (d.price != null) found.push("preço");
    setReadInfo(
      res.message ??
        (found.length ? `Encontrado: ${found.join(", ")}. Confira antes de salvar.` : "Não achei marca nem preço nesta página. Preencha à mão."),
    );
  }

  function submit() {
    start(async () => {
      const payload = {
        store_name: store,
        product_url: url || null,
        price: parseMoney(price),
        notes,
        model_id: modelChoice && modelChoice !== NEW ? modelChoice : null,
        new_model: modelChoice === NEW ? { brand, model: modelName } : null,
      };
      const res = offer ? await updateOffer(offer.id, productId, payload) : await createOffer(productId, payload);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Salvo");
      onClose();
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={offer ? "Editar link" : "Novo link"}
      description="Cole o link: a loja, o modelo e o preço são preenchidos quando possível."
      footer={
        <Button className="w-full" size="lg" onClick={submit} loading={pending} disabled={!store.trim() || reading}>
          Salvar
        </Button>
      }
    >
      <form
        className="space-y-4 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div>
          <Label htmlFor="o-url">Link do produto</Label>
          <div className="relative">
            <Input
              id="o-url"
              data-autofocus
              type="url"
              inputMode="url"
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onPaste={(e) => {
                const t = e.clipboardData.getData("text");
                if (t) setTimeout(() => read(t), 0);
              }}
              onBlur={() => read(url)}
              className="pr-10"
            />
            {reading ? <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-warm-400" /> : null}
          </div>
          {reading ? <p className="mt-1.5 text-[12.5px] text-warm-500">Lendo a página da loja…</p> : null}
          {readInfo && !reading ? (
            <p className="mt-1.5 flex items-start gap-1.5 text-[12.5px] text-warm-600">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c9a66b]" />
              {readInfo}
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="o-store">Loja</Label>
            <Input id="o-store" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Amazon" />
          </div>
          <div>
            <Label htmlFor="o-price" hint="por unidade">
              Preço
            </Label>
            <MoneyInput id="o-price" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
        <div>
          <Label htmlFor="o-model">Modelo</Label>
          <Select id="o-model" value={modelChoice} onChange={(e) => setModelChoice(e.target.value)}>
            <option value="">Sem modelo definido</option>
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {[m.brand, m.model].filter(Boolean).join(" ")}
              </option>
            ))}
            <option value={NEW}>+ Novo modelo…</option>
          </Select>
        </div>
        {modelChoice === NEW ? (
          <div className="grid animate-fade-in grid-cols-2 gap-3 rounded-2xl bg-sand-50 p-3">
            <div>
              <Label htmlFor="o-brand">Marca</Label>
              <Input id="o-brand" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Mondial" />
            </div>
            <div>
              <Label htmlFor="o-mname">Modelo</Label>
              <Input id="o-mname" value={modelName} onChange={(e) => setModelName(e.target.value)} placeholder="AFN-50" />
            </div>
          </div>
        ) : null}
        <div>
          <Label htmlFor="o-notes">Observação</Label>
          <Textarea id="o-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Frete grátis, cor preta, cupom…" className="min-h-[64px]" />
        </div>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}

type ModelSheetProps = { open: boolean; onClose: () => void; productId: string; model?: ProductModel };

export function ModelSheet(props: ModelSheetProps) {
  if (!props.open) return null;
  return <ModelSheetInner key={props.model?.id ?? "new"} {...props} />;
}

function ModelSheetInner({ open, onClose, productId, model }: ModelSheetProps) {
  const [brand, setBrand] = useState(model?.brand ?? "");
  const [name, setName] = useState(model?.model ?? "");
  const [notes, setNotes] = useState(model?.notes ?? "");
  const [pending, start] = useTransition();

  function submit() {
    start(async () => {
      const input = { brand, model: name, notes };
      const res = model ? await updateModel(model.id, input) : await createModel(productId, input);
      if (!res.ok) return void toast.error(res.error);
      toast.success(res.message ?? "Salvo");
      onClose();
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={model ? "Editar modelo" : "Novo modelo"}
      size="sm"
      footer={
        <Button className="w-full" onClick={submit} loading={pending} disabled={!brand.trim() && !name.trim()}>
          Salvar
        </Button>
      }
    >
      <form
        className="space-y-4 pt-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="m-brand">Marca</Label>
            <Input id="m-brand" data-autofocus value={brand} onChange={(e) => setBrand(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="m-model">Modelo</Label>
            <Input id="m-model" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </div>
        <div>
          <Label htmlFor="m-notes">Observação</Label>
          <Input id="m-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="5,5 L, inox, 127 V…" />
        </div>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
