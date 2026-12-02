import {
  Button,
  FieldError,
  Form,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  TextField,
} from "@heroui/react";
import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { type DemoTask, statusLabels, type TaskKind, type TaskStatus } from "./demo-data";
export type TaskInput = Omit<DemoTask, "id" | "createdAt">;
/** 编辑单条演示任务的本地记录。 */
export function TaskEditor({
  task,
  onClose,
  onSave,
}: {
  task: DemoTask | null;
  onClose: () => void;
  onSave: (input: TaskInput) => void;
}) {
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "queued");
  const [kind, setKind] = useState<TaskKind>(task?.kind ?? "商品主图");
  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Modal.Container size="md">
        <Modal.Dialog className="task-editor">
          <Modal.Header>
            <Modal.Heading>{task ? "编辑任务记录" : "新增任务记录"}</Modal.Heading>
            <Button isIconOnly variant="ghost" aria-label="关闭编辑弹窗" onPress={onClose}>
              <UiIcon icon={IconX} size={20} />
            </Button>
          </Modal.Header>
          <Form
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              onSave({
                title: String(form.get("title") ?? "").trim(),
                organization: String(form.get("organization") ?? "").trim(),
                credits: Number(form.get("credits")),
                status,
                kind,
              });
            }}
          >
            <Modal.Body>
              <TextField
                name="title"
                isRequired
                defaultValue={task?.title ?? ""}
                validate={(v) => (v.trim() ? null : "请输入任务名称")}
              >
                <Label>任务名称</Label>
                <Input placeholder="例如：秋冬床品主图" maxLength={80} />
                <FieldError>请输入任务名称</FieldError>
              </TextField>
              <TextField
                name="organization"
                isRequired
                defaultValue={task?.organization ?? ""}
                validate={(v) => (v.trim() ? null : "请输入所属组织")}
              >
                <Label>所属组织</Label>
                <Input placeholder="请输入组织名称" maxLength={40} />
                <FieldError>请输入所属组织</FieldError>
              </TextField>
              <div className="editor-fields">
                <Select
                  value={kind}
                  onChange={(v) => {
                    if (v === "商品主图" || v === "场景生图" || v === "图片编辑") setKind(v);
                  }}
                >
                  <Label>任务类型</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {["商品主图", "场景生图", "图片编辑"].map((v) => (
                        <ListBox.Item key={v} id={v} textValue={v}>
                          {v}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
                <Select
                  value={status}
                  onChange={(v) => {
                    if (v === "completed" || v === "running" || v === "queued" || v === "failed")
                      setStatus(v);
                  }}
                >
                  <Label>任务状态</Label>
                  <Select.Trigger>
                    <Select.Value />
                    <Select.Indicator />
                  </Select.Trigger>
                  <Select.Popover>
                    <ListBox>
                      {Object.entries(statusLabels).map(([id, label]) => (
                        <ListBox.Item key={id} id={id} textValue={label}>
                          {label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      ))}
                    </ListBox>
                  </Select.Popover>
                </Select>
              </div>
              <TextField
                name="credits"
                type="number"
                isRequired
                defaultValue={String(task?.credits ?? 20)}
                validate={(v) =>
                  /^\d+$/.test(v) && Number(v) <= 10000 ? null : "请输入 0–10000 的整数"
                }
              >
                <Label>积分</Label>
                <Input min={0} max={10000} step={1} />
                <FieldError>请输入 0–10000 的整数</FieldError>
              </TextField>
              <p className="editor-note">本次操作只修改演示记录，不提交生成任务或产生扣费。</p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" onPress={onClose}>
                取消
              </Button>
              <Button type="submit" variant="primary">
                保存记录
              </Button>
            </Modal.Footer>
          </Form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
