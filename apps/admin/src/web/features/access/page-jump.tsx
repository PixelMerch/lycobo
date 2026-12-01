import { Button, Form, Input, TextField, toast } from "@heroui/react";
import { useState } from "react";
import { parseJumpPage } from "./pagination-window";

/** 校验并跳转到管理列表页码。 */
export function PageJump({
  current,
  pages,
  isDisabled,
  onChange,
}: {
  current: number;
  pages: number;
  isDisabled: boolean;
  onChange: (page: number) => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <Form
      className="page-jump-form"
      aria-label="跳转分页"
      onSubmit={(event) => {
        event.preventDefault();
        const target = parseJumpPage(draft, pages);
        if (target === null) {
          toast.danger(`请输入 1 至 ${pages} 之间的整数页码`);
          return;
        }
        onChange(target);
        setDraft("");
      }}
    >
      <span>前往</span>
      <TextField aria-label="跳转页码" value={draft} onChange={setDraft} isDisabled={isDisabled}>
        <Input inputMode="numeric" placeholder={String(current)} />
      </TextField>
      <span>页</span>
      <Button size="sm" variant="secondary" type="submit" isDisabled={isDisabled}>
        跳转
      </Button>
    </Form>
  );
}
