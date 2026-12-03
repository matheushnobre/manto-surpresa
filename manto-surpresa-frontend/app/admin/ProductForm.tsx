"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  ImageIcon,
  Loader2,
  PackagePlus,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createBoxProduct } from "@/services/adminService";
import { Box } from "@/types/box";

interface ProductFormProps {
  boxes: Box[];
  loadingBoxes: boolean;
  onBoxCreated: () => void;
}

const SUGGESTED_IMAGES = [
  "box_classica.png",
  "box_retro.png",
  "box_selecao.png",
];

export default function ProductForm({
  boxes,
  loadingBoxes,
  onBoxCreated,
}: ProductFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [price, setPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const normalizedPrice = Number(price.replace(",", "."));
    if (!name.trim() || !description.trim() || !image.trim()) {
      setErrorMessage("Preencha todos os campos obrigatórios.");
      return;
    }

    if (Number.isNaN(normalizedPrice) || normalizedPrice <= 0) {
      setErrorMessage("Informe um preço válido maior que zero.");
      return;
    }

    setSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const created = await createBoxProduct({
        name: name.trim(),
        description: description.trim(),
        image: image.trim(),
        price: normalizedPrice,
      });

      setSuccessMessage(
        `Produto "${created.name}" cadastrado com sucesso!`
      );
      setName("");
      setDescription("");
      setImage("");
      setPrice("");
      onBoxCreated();
    } catch (error) {
      if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Erro ao cadastrar o novo produto.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="grid gap-8 lg:grid-cols-[1.05fr_1fr]">
      <div className="rounded-2xl border-4 border-primary bg-white p-6 shadow-[7px_7px_0px_#0E2357]">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-primary bg-secondary text-primary">
            <PackagePlus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-primary">
              Cadastrar Novo Produto
            </h2>
            <p className="text-xs text-gray-600">
              Adicione uma nova box surpresa ao catálogo da loja.
            </p>
          </div>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <Field>
            <FieldLabel htmlFor="box-name" className="text-primary font-semibold">
              Nome do produto
            </FieldLabel>
            <Input
              id="box-name"
              type="text"
              placeholder="Ex: Box Europa"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={submitting}
              className="border-primary/40"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="box-price" className="text-primary font-semibold">
              Preço (R$)
            </FieldLabel>
            <Input
              id="box-price"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Ex: 149.90"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              disabled={submitting}
              className="border-primary/40"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="box-image" className="text-primary font-semibold">
              Arquivo da imagem
            </FieldLabel>
            <Input
              id="box-image"
              type="text"
              placeholder="Ex: box_classica.png"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              required
              disabled={submitting}
              className="border-primary/40"
            />
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500">Sugestões disponíveis:</span>
              {SUGGESTED_IMAGES.map((imgName) => (
                <button
                  key={imgName}
                  type="button"
                  onClick={() => setImage(imgName)}
                  className={`rounded-md border px-2 py-0.5 text-xs font-medium transition cursor-pointer ${
                    image === imgName
                      ? "border-primary bg-secondary text-primary"
                      : "border-gray-300 bg-gray-50 text-gray-700 hover:border-primary"
                  }`}
                >
                  {imgName}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              Nome do arquivo dentro de <code className="rounded bg-gray-100 px-1">/public/assets/boxes/</code>.
            </p>
          </Field>

          <Field>
            <FieldLabel htmlFor="box-description" className="text-primary font-semibold">
              Descrição
            </FieldLabel>
            <textarea
              id="box-description"
              rows={4}
              placeholder="Descreva os detalhes da box surpresa..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              disabled={submitting}
              className="w-full rounded-lg border border-primary/40 bg-transparent px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
            />
          </Field>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-800"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#5CFF5C] py-5 text-base font-bold text-primary"
          >
            {submitting ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cadastrando produto...
              </span>
            ) : (
              "Cadastrar Produto"
            )}
          </Button>
        </form>
      </div>

      <div className="rounded-2xl border-4 border-primary bg-white p-6 shadow-[7px_7px_0px_#0E2357]">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-primary">
              Produtos Cadastrados ({boxes.length})
            </h2>
          </div>
        </div>

        {loadingBoxes && boxes.length === 0 ? (
          <div className="flex items-center justify-center py-12 gap-2 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm">Carregando produtos...</span>
          </div>
        ) : boxes.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-500">
            Nenhum produto cadastrado até o momento.
          </div>
        ) : (
          <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
            {boxes.map((box) => (
              <div
                key={box.id}
                className="flex items-start gap-4 rounded-xl border-2 border-primary/20 bg-[#CDEBFD]/25 p-3.5"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-primary/30 bg-white">
                  {box.image ? (
                    <Image
                      src={`/assets/boxes/${box.image}`}
                      alt={box.name}
                      width={64}
                      height={64}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-gray-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-primary">{box.name}</h3>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-sm font-bold text-primary border border-primary/30">
                      R${" "}
                      {Number(box.price).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                    {box.description}
                  </p>
                  <p className="mt-1.5 text-[11px] text-gray-500">
                    ID #{box.id} • Imagem: <span className="font-mono">{box.image}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
