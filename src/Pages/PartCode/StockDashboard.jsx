import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, Col, Empty, Input, InputNumber, Row, Segmented, Select, Space, Spin, Table, Tag, Typography } from "antd";
import { ReloadOutlined, SaveOutlined } from "@ant-design/icons";
import { imsAxios } from "../../axiosInterceptor";
import { useToast } from "../../hooks/useToast.js";

const { Text, Title } = Typography;

// keep in sync with backend routes/INVENTORY/partCode/stockDashboard.js
const STATUS = {
  SOS: { label: "SOS", color: "#c0392b", tag: "error" },
  OK: { label: "OK", color: "#1b7a4e", tag: "success" },
  OVERSTOCK: { label: "Overstock", color: "#b07d00", tag: "warning" },
};
const RANK = { SOS: 0, OK: 1, OVERSTOCK: 2 };

const fmt = (n) => (n === null || n === undefined ? "–" : Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }));

const partColumns = (extra = []) => [
  {
    title: "Part",
    dataIndex: "partNo",
    width: 130,
    render: (v, r) => (
      <>
        <Text strong style={{ fontFamily: "monospace" }}>{v}</Text>
        {r.newPartNo && r.newPartNo !== v && <div style={{ fontSize: 11, color: "#888" }}>{r.newPartNo}</div>}
      </>
    ),
  },
  { title: "Name", dataIndex: "name", ellipsis: true },
  {
    title: "Used in",
    dataIndex: "models",
    width: 220,
    render: (m) => <Text style={{ fontSize: 12 }}>{m.map((x) => x.name).join(", ")}</Text>,
  },
  { title: "Stock", dataIndex: "stock", width: 100, align: "right", render: (v, r) => `${fmt(v)} ${r.uom || ""}` },
  { title: "Daily use", dataIndex: "dailyUse", width: 100, align: "right", render: fmt },
  {
    title: "Days",
    dataIndex: "days",
    width: 80,
    align: "right",
    render: (v, r) => <Text strong style={{ color: STATUS[r.status].color }}>{fmt(v)}</Text>,
  },
  ...extra,
];

const ROWS_SOS = partColumns([
  { title: "Short by", dataIndex: "shortBy", width: 100, align: "right", render: (v) => <Text strong type="danger">{fmt(v)}</Text> },
]);
const ROWS_OVER = partColumns();
const ROWS_ALL = partColumns([
  { title: "Status", dataIndex: "status", width: 100, render: (s) => <Tag color={STATUS[s].tag}>{STATUS[s].label}</Tag> },
]);

function Section({ title, help, children }) {
  return (
    <Card size="small" style={{ borderRadius: 8, marginTop: 12 }} title={<span>{title} <Text type="secondary" style={{ fontWeight: 400, fontSize: 12, marginLeft: 8 }}>{help}</Text></span>}>
      {children}
    </Card>
  );
}

function Dashboard({ onOpenPlan }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    const response = await imsAxios.get("/partCode/stock/dashboard");
    setLoading(false);
    if (response.success) {
      setData(response.data);
      setError("");
    } else {
      setData(null);
      setError(response.message?.msg || response.message || "Could not load the dashboard");
    }
  };
  useEffect(() => {
    load();
  }, []);

  const parts = useMemo(() => {
    if (!data) return [];
    const s = search.trim().toLowerCase();
    return data.parts.filter(
      (p) =>
        (!model || p.models.some((m) => m.id === model)) &&
        (!s || [p.partNo, p.newPartNo, p.name].some((x) => String(x || "").toLowerCase().includes(s)))
    );
  }, [data, model, search]);

  const sos = useMemo(() => parts.filter((p) => p.status === "SOS").sort((a, b) => b.shortBy - a.shortBy), [parts]);
  const over = useMemo(() => parts.filter((p) => p.status === "OVERSTOCK").sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity)), [parts]);
  const all = useMemo(() => [...parts].sort((a, b) => RANK[a.status] - RANK[b.status] || (a.days ?? Infinity) - (b.days ?? Infinity)), [parts]);
  const t = data?.thresholds || { sosBelow: 4, overstockFrom: 7 };

  return (
    <Spin spinning={loading}>
      <Space style={{ marginBottom: 4 }} wrap>
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        <Input.Search allowClear placeholder="Search part code / name" style={{ width: 260 }} onChange={(e) => setSearch(e.target.value)} />
        <Text type="secondary" style={{ fontSize: 12 }}>
          Raw-material days of stock against the daily plan. SOS under {t.sosBelow} days · OK {t.sosBelow} to under {t.overstockFrom} · Overstock {t.overstockFrom}+.
          {data && ` Updated ${data.generatedAt}.`}
        </Text>
      </Space>

      {error && (
        <Alert type="info" showIcon style={{ marginTop: 8 }} message={error} action={<Button size="small" onClick={onOpenPlan}>Open Plan</Button>} />
      )}

      {data && (
        <>
          <Section title="By model" help="How many of each model's BOM parts are SOS, OK or Overstock. Click a model to filter the lists below.">
            <Row gutter={[8, 8]}>
              {data.models.map((m) => {
                const active = model === m.id;
                return (
                  <Col key={m.id} xs={24} sm={12} md={8} lg={6}>
                    <div
                      onClick={() => setModel(active ? null : m.id)}
                      style={{
                        cursor: "pointer",
                        border: `1px solid ${active ? "#3d6a8c" : "#e5e7e5"}`,
                        background: active ? "#eef4f8" : "#fff",
                        borderRadius: 8,
                        padding: "8px 10px",
                      }}
                    >
                      <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.name}</div>
                      <div style={{ fontSize: 11, color: "#888", marginBottom: 6 }}>{fmt(m.dailyQty)} / day · {m.parts} parts</div>
                      <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", background: "#eee" }}>
                        {["SOS", "OK", "OVERSTOCK"].map((s) => m[s] > 0 && <div key={s} style={{ flex: m[s], background: STATUS[s].color }} />)}
                      </div>
                      <Space size={4} style={{ marginTop: 6 }}>
                        {["SOS", "OK", "OVERSTOCK"].map((s) => (
                          <Tag key={s} color={STATUS[s].tag} style={{ margin: 0 }}>{STATUS[s].label} {m[s]}</Tag>
                        ))}
                      </Space>
                    </div>
                  </Col>
                );
              })}
            </Row>
            {model && <Button type="link" size="small" style={{ padding: 0, marginTop: 6 }} onClick={() => setModel(null)}>Show all models</Button>}
          </Section>

          <Section title={`Buy now (${sos.length})`} help={`SOS parts, largest shortfall first. Short by = qty needed to reach ${t.sosBelow} days of stock.`}>
            <Table size="small" rowKey="key" columns={ROWS_SOS} dataSource={sos} pagination={{ pageSize: 10, hideOnSinglePage: true }} locale={{ emptyText: <Empty description="No SOS parts" /> }} />
          </Section>

          <Section title={`Hold inward (${over.length})`} help={`Overstock parts (${t.overstockFrom}+ days), most days of stock first.`}>
            <Table size="small" rowKey="key" columns={ROWS_OVER} dataSource={over} pagination={{ pageSize: 10, hideOnSinglePage: true }} />
          </Section>

          <Section title={`All parts (${all.length})`} help="Every part in the plan, most urgent first.">
            <Table size="small" rowKey="key" columns={ROWS_ALL} dataSource={all} pagination={{ pageSize: 20, hideOnSinglePage: true }} />
          </Section>
        </>
      )}
    </Spin>
  );
}

function Plan({ onSaved }) {
  const { showToast } = useToast();
  const [boms, setBoms] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selected, setSelected] = useState([]);
  const [qty, setQty] = useState({});
  const [search, setSearch] = useState("");
  const [onlyPlanned, setOnlyPlanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const response = await imsAxios.get("/partCode/stock/plan");
    setLoading(false);
    if (response.success) {
      setBoms(response.data.boms);
      setLocations(response.data.locations);
      setSelected(response.data.selectedLocations);
      setQty(Object.fromEntries(response.data.boms.map((b) => [b.subject_id, b.daily_qty])));
    }
  };
  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return boms.filter(
      (b) => (!onlyPlanned || qty[b.subject_id] > 0) && (!s || [b.subject_name, b.sku].some((x) => String(x || "").toLowerCase().includes(s)))
    );
  }, [boms, search, onlyPlanned, qty]);

  const changed = boms.filter((b) => Number(qty[b.subject_id] || 0) !== Number(b.daily_qty));

  const save = async () => {
    if (!selected.length) return showToast("Select at least one store location", "error");
    setSaving(true);
    const response = await imsAxios.post("/partCode/stock/plan", {
      locations: selected,
      plans: changed.map((b) => ({ subject_id: b.subject_id, daily_qty: Number(qty[b.subject_id] || 0) })),
    });
    setSaving(false);
    if (response.success) {
      showToast(response.message, "success");
      await load();
      onSaved();
    } else {
      showToast(response.message?.msg || response.message, "error");
    }
  };

  return (
    <Spin spinning={loading}>
      <Space direction="vertical" style={{ width: "100%" }}>
        <div>
          <Text strong>Store locations</Text>
          <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>Stock is the closing balance of these locations together.</Text>
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: "100%", marginTop: 4 }}
            placeholder="Select RM store locations"
            options={locations}
            value={selected}
            onChange={setSelected}
          />
        </div>
        <Space wrap>
          <Input.Search allowClear placeholder="Search model / SKU" style={{ width: 260 }} onChange={(e) => setSearch(e.target.value)} />
          <Segmented value={onlyPlanned ? "planned" : "all"} onChange={(v) => setOnlyPlanned(v === "planned")} options={[{ label: "All models", value: "all" }, { label: "Planned only", value: "planned" }]} />
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={save}>
            Save plan{changed.length ? ` (${changed.length} changed)` : ""}
          </Button>
          <Text type="secondary" style={{ fontSize: 12 }}>Daily qty = units of the model produced per day. 0 leaves the model out.</Text>
        </Space>
        <Table
          size="small"
          rowKey="subject_id"
          dataSource={shown}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
          columns={[
            { title: "Model (FG BOM)", dataIndex: "subject_name" },
            { title: "SKU", dataIndex: "sku", width: 160 },
            {
              title: "Daily qty",
              dataIndex: "subject_id",
              width: 140,
              render: (id) => <InputNumber min={0} style={{ width: "100%" }} value={qty[id]} onChange={(v) => setQty((q) => ({ ...q, [id]: v ?? 0 }))} />,
            },
            { title: "Last updated", dataIndex: "updated_at", width: 170, render: (v) => <Text type="secondary" style={{ fontSize: 12 }}>{v || "–"}</Text> },
          ]}
        />
      </Space>
    </Spin>
  );
}

export default function StockDashboard() {
  const [view, setView] = useState("dashboard");
  const [version, setVersion] = useState(0);
  return (
    <div style={{ height: "calc(100vh - 115px)", overflowY: "auto", background: "#f6f7f6" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "16px 20px" }}>
        <Space style={{ marginBottom: 12 }} align="center">
          <Title level={4} style={{ margin: 0 }}>Stock Dashboard</Title>
          <Segmented value={view} onChange={setView} options={[{ label: "Dashboard", value: "dashboard" }, { label: "Plan", value: "plan" }]} />
        </Space>
        <Card size="small" style={{ borderRadius: 8 }}>
          {view === "dashboard" ? (
            <Dashboard key={version} onOpenPlan={() => setView("plan")} />
          ) : (
            <Plan onSaved={() => setVersion((v) => v + 1)} />
          )}
        </Card>
      </div>
    </div>
  );
}
