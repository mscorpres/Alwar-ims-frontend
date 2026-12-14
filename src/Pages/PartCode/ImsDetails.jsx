import { useEffect, useRef, useState } from "react";
import { Button, Checkbox, Col, Descriptions, Form, Input, InputNumber, Row, Select, Space, Spin, Table } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { imsAxios } from "../../axiosInterceptor";

// IMS component details captured with a part code request, the same fields as Master > Materials > Add New Component.
// Component name = formatted part name, part code = the assigned final code, type = Others.
export const EMPTY_IMS_DETAILS = { uom: undefined, group: undefined, subgroup: undefined, new_partno: "", pia_status: "N", description: "", hsns: [] };

export const imsDetailsMissing = (d) => {
  if (!d?.uom) return "UoM is required";
  if (!d?.group) return "Group is required";
  if (!d?.subgroup) return "Sub group is required";
  if (!d?.hsns?.length) return "Add at least one HSN code";
  return null;
};

const toOptions = (data = [], text = "text", value = "id") => data.map((r) => ({ label: r[text], value: r[value] }));

export function ImsDetailsForm({ value = EMPTY_IMS_DETAILS, onChange, label }) {
  const [uoms, setUoms] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subgroups, setSubgroups] = useState([]);
  const [hsnOptions, setHsnOptions] = useState([]);
  const [hsnLoading, setHsnLoading] = useState(false);
  const [hsn, setHsn] = useState({ code: undefined, percentage: undefined });
  const timer = useRef();

  const set = (patch) => onChange({ ...value, ...patch });

  useEffect(() => {
    imsAxios.post("uom/uomSelect2").then((r) => r?.success && setUoms(toOptions(r.data)));
    imsAxios.post("/groups/groupSelect2").then((r) => r?.success && setGroups(toOptions(r.data)));
  }, []);

  useEffect(() => {
    setSubgroups([]);
    if (!value.group) return;
    imsAxios.get(`/backend/sub-group/${value.group}`).then((r) => r?.success && setSubgroups(toOptions(r.data, "name", "key")));
  }, [value.group]);

  const searchHsn = (search) => {
    clearTimeout(timer.current);
    if (!search || search.trim().length < 2) return;
    timer.current = setTimeout(async () => {
      setHsnLoading(true);
      const r = await imsAxios.post("/backend/searchHsn", { searchTerm: search.trim() });
      setHsnLoading(false);
      setHsnOptions(r?.success ? toOptions(r.data) : []);
    }, 300);
  };

  const addHsn = () => {
    if (!hsn.code || hsn.percentage === undefined || hsn.percentage === null) return;
    set({ hsns: [...(value.hsns || []).filter((h) => h.code !== hsn.code.value), { code: hsn.code.value, label: hsn.code.label, percentage: hsn.percentage }] });
    setHsn({ code: undefined, percentage: undefined });
  };

  return (
    <>
      <Row gutter={8}>
        <Col span={24}>
          <Form.Item label={label("TYPE")}>
            <Input value="Others" disabled />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={label("UOM")} required>
            <Select showSearch optionFilterProp="label" placeholder="Select UoM" options={uoms} value={value.uom}
              onChange={(v, o) => set({ uom: v, uom_label: o?.label })} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={label("GROUP")} required>
            <Select showSearch optionFilterProp="label" placeholder="Select group" options={groups} value={value.group}
              onChange={(v, o) => set({ group: v, group_label: o?.label, subgroup: undefined, subgroup_label: undefined })} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={label("SUB GROUP")} required>
            <Select showSearch optionFilterProp="label" placeholder="Select sub group" options={subgroups} value={value.subgroup} disabled={!value.group}
              onChange={(v, o) => set({ subgroup: v, subgroup_label: o?.label })} />
          </Form.Item>
        </Col>
        <Col span={16}>
          <Form.Item label={label("CAT PART CODE")}>
            <Input value={value.new_partno} onChange={(e) => set({ new_partno: e.target.value })} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={label("PIA")}>
            <Checkbox checked={value.pia_status === "Y"} onChange={(e) => set({ pia_status: e.target.checked ? "Y" : "N" })}>Enable PIA</Checkbox>
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item label={label("DESCRIPTION")}>
            <Input.TextArea rows={2} value={value.description} onChange={(e) => set({ description: e.target.value })} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={label("HSN CODES")} required style={{ marginBottom: 0 }}>
        <Space.Compact style={{ width: "100%" }}>
          <Select showSearch labelInValue filterOption={false} placeholder="Search HSN code" style={{ width: "65%" }} value={hsn.code}
            onSearch={searchHsn} options={hsnOptions} notFoundContent={hsnLoading ? <Spin size="small" /> : "Type at least 2 characters"}
            onChange={(v) => setHsn((h) => ({ ...h, code: v }))} />
          <InputNumber min={0} max={100} placeholder="%" addonAfter="%" style={{ width: "25%" }} value={hsn.percentage}
            onChange={(v) => setHsn((h) => ({ ...h, percentage: v }))} />
          <Button icon={<PlusOutlined />} onClick={addHsn} disabled={!hsn.code || hsn.percentage === undefined || hsn.percentage === null}>Add</Button>
        </Space.Compact>
        {value.hsns?.length > 0 && (
          <Table size="small" style={{ marginTop: 8 }} rowKey="code" pagination={false} dataSource={value.hsns}
            columns={[
              { title: "HSN", dataIndex: "label" },
              { title: "%", dataIndex: "percentage", width: 70 },
              { title: "", width: 40, render: (_, r) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => set({ hsns: value.hsns.filter((h) => h.code !== r.code) })} /> },
            ]} />
        )}
      </Form.Item>
    </>
  );
}

// details as saved on the request; backend may return them as an object or a JSON string
export const readImsDetails = (request) => {
  const raw = request?.imsDetails ?? request?.ims_details;
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return raw;
};

export function ImsDetailsView({ details }) {
  if (!details) return null;
  return (
    <Descriptions size="small" column={1} bordered style={{ marginTop: 12 }} title={<span style={{ fontSize: 13 }}>IMS item details</span>}>
      <Descriptions.Item label="UoM">{details.uom_label || details.uom}</Descriptions.Item>
      <Descriptions.Item label="Group">{details.group_label || details.group}</Descriptions.Item>
      <Descriptions.Item label="Sub group">{details.subgroup_label || details.subgroup}</Descriptions.Item>
      {details.new_partno && <Descriptions.Item label="Cat part code">{details.new_partno}</Descriptions.Item>}
      <Descriptions.Item label="PIA">{details.pia_status === "Y" ? "Enabled" : "No"}</Descriptions.Item>
      {details.description && <Descriptions.Item label="Description">{details.description}</Descriptions.Item>}
      <Descriptions.Item label="HSN">{(details.hsns || []).map((h) => `${h.label || h.code} · ${h.percentage}%`).join(", ")}</Descriptions.Item>
    </Descriptions>
  );
}

// Creates the IMS component for an assigned code (same api as Master > Materials) and links it to the request.
// Returns { success, message }.
export async function createImsComponent(request, code, details) {
  const payload = {
    part: code,
    uom: details.uom,
    component: request.partName,
    new_partno: details.new_partno || "",
    comp_type: "O",
    notes: details.description || "",
    group: details.group,
    subgroup: details.subgroup,
    attr_category: "O",
    attr_code: "--",
    hsns: details.hsns.map((h) => h.code),
    taxs: details.hsns.map((h) => h.percentage),
    attr_raw: "",
    manufacturing_code: null,
    pia_status: details.pia_status || "N",
  };
  const verify = await imsAxios.post("/component/addComponent/verify", payload);
  if (!verify?.success) return { success: false, message: verify?.message || "IMS verification failed" };
  const save = await imsAxios.post("/component/addComponent/save", payload);
  if (!save?.success) return { success: false, message: save?.message || "IMS component could not be created" };

  // find the new component's key to link it to the request
  const found = await imsAxios.post("/backend/getComponentByNameAndNo", { search: code });
  const match = found?.success && found.data.find((c) => String(c.text).toUpperCase().includes(code.toUpperCase()));
  if (!match) return { success: false, message: `Component ${code} created in IMS, but it could not be linked. Link it manually.` };
  const link = await imsAxios.post(`/partCode/requests/${request.id}/link`, { component_key: match.id });
  if (!link?.success) return { success: false, message: `Component ${code} created in IMS, linking failed: ${link?.message}` };
  return { success: true, message: `Component ${code} created in IMS and linked` };
}
