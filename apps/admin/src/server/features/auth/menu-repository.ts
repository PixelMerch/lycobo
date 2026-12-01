import type postgres from "postgres";
import { z } from "zod";
import { type MenuInput, menuEntrySchema, validateMenu } from "./menu-catalog.js";
/** 组装菜单持久化和审计操作。 */
export function adminMenus(sql: postgres.Sql) {
  return {
    async list() {
      return z
        .array(menuEntrySchema)
        .parse(await sql`select * from admin_menu_entries order by sort_order,created_at,id`);
    },
    async save(actor: string, existingId: string | undefined, input: MenuInput) {
      return sql.begin(async (tx) => {
        let id = existingId;
        await tx`lock table admin_menu_entries in share row exclusive mode`;
        const rows = z.array(menuEntrySchema).parse(await tx`select * from admin_menu_entries`);
        validateMenu(input, rows, id);
        if (id)
          await tx`update admin_menu_entries set parent_id=${input.parentId},title=${input.title},type=${input.type},page_id=${input.pageId},permission=${input.permission},icon=${input.icon},sort_order=${input.sortOrder},visible=${input.visible ? 1 : 0} where id=${id}`;
        else {
          const [row] =
            await tx`insert into admin_menu_entries(parent_id,title,type,page_id,permission,icon,sort_order,visible) values (${input.parentId},${input.title},${input.type},${input.pageId},${input.permission},${input.icon},${input.sortOrder},${input.visible ? 1 : 0}) returning id`;
          id = z.uuid().parse(row?.id);
        }
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.menu.save',${id})`;
        return { id };
      });
    },
    async remove(actor: string, id: string) {
      return sql.begin(async (tx) => {
        await tx`lock table admin_menu_entries in share row exclusive mode`;
        const [row] = await tx`select protected from admin_menu_entries where id=${id}`;
        if (!row) throw new Error("MENU_NOT_FOUND");
        if (row.protected) throw new Error("MENU_PROTECTED");
        if ((await tx`select id from admin_menu_entries where parent_id=${id} limit 1`).length)
          throw new Error("MENU_HAS_CHILDREN");
        await tx`delete from admin_menu_entries where id=${id}`;
        await tx`insert into model_audit_events(administrator_id,action,resource_id) values (${actor},'admin.menu.delete',${id})`;
        return { saved: true };
      });
    },
  };
}
export type AdminMenus = ReturnType<typeof adminMenus>;
