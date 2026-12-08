import React, { useEffect, useState } from "react";
import { Alert, Col, Form, Input, Modal, Row, Select } from "antd";
import { imsAxios } from "../../../../axiosInterceptor";

const lastUsedKey = (direction) => `rmTransferChallan:last:${direction}`;

const readLastUsed = (direction) => {
  try {
    return JSON.parse(localStorage.getItem(lastUsedKey(direction)) || "null");
  } catch (e) {
    return null;
  }
};

const saveLastUsed = (direction, values) => {
  try {
    localStorage.setItem(lastUsedKey(direction), JSON.stringify(values));
  } catch (e) {
    // storage unavailable - ignore
  }
};

// Searchable address select. kind: "billing" | "dispatch"
function AddressSelect({ kind, value, onChange, placeholder }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async (search = "") => {
    try {
      setLoading(true);
      const url =
        kind === "billing"
          ? "/backend/billingAddressList"
          : "/backend/dispatchAddressList";
      const response = await imsAxios.post(url, { search });
      const list = (response?.data || []).map((r) =>
        kind === "billing"
          ? { label: r.text, value: r.id }
          : { label: r.label, value: r.key },
      );
      setOptions((prev) => {
        // keep the selected option visible even if it is not in the search result
        const selected = prev.find((o) => o.value === value?.value);
        return selected && !list.some((o) => o.value === selected.value)
          ? [selected, ...list]
          : list;
      });
    } catch (error) {
      setOptions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <Select
      showSearch
      labelInValue
      allowClear
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      filterOption={false}
      onSearch={(s) => load(s)}
      loading={loading}
      options={
        value && !options.some((o) => o.value === value.value)
          ? [value, ...options]
          : options
      }
      style={{ width: "100%" }}
    />
  );
}

/**
 * Challan details for a completed B34 <-> AL RM transfer (opened from View Transaction).
 * onSubmit(challan) gets { bill_from_code, dispatch_from_code, ship_to_code, vehicle_no, other_ref }.
 */
export default function ChallanDetailsModal({
  open,
  directions = [],
  transactionId,
  loading,
  onCancel,
  onSubmit,
}) {
  const [form] = Form.useForm();
  const direction = directions[0] || "";

  useEffect(() => {
    if (open) {
      form.resetFields();
      const last = readLastUsed(direction);
      if (last) form.setFieldsValue(last);
    }
  }, [open, direction]);

  const handleOk = async () => {
    const values = await form.validateFields();
    saveLastUsed(direction, {
      billFrom: values.billFrom,
      dispatchFrom: values.dispatchFrom,
      shipTo: values.shipTo,
    });
    onSubmit({
      bill_from_code: values.billFrom?.value,
      dispatch_from_code: values.dispatchFrom?.value,
      ship_to_code: values.shipTo?.value,
      vehicle_no: values.vehicleNo || "",
      other_ref: values.otherRef || "",
    });
  };

  return (
    <Modal
      open={open}
      title={`Create Challan (${direction})`}
      okText="Create Challan"
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      maskClosable={false}
      destroyOnClose
      width={720}
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={`Challan will be created for all ${direction} items of transaction ${transactionId || ""}. After that you can print it and generate the E-Way Bill from the same menu.`}
      />
      <Form form={form} layout="vertical">
        <Row gutter={12}>
          <Col span={24}>
            <Form.Item
              name="billFrom"
              label="Bill From (Company)"
              rules={[{ required: true, message: "Please select Bill From" }]}
            >
              <AddressSelect kind="billing" placeholder="Select billing address" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="dispatchFrom"
              label={`Dispatch From (${direction.split(" → ")[0] || ""})`}
              rules={[{ required: true, message: "Please select Dispatch From" }]}
            >
              <AddressSelect kind="dispatch" placeholder="Select dispatch address" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="shipTo"
              label={`Ship To (${direction.split(" → ")[1] || ""})`}
              rules={[
                { required: true, message: "Please select Ship To" },
                ({ getFieldValue }) => ({
                  validator(_, v) {
                    if (v && v.value === getFieldValue("dispatchFrom")?.value) {
                      return Promise.reject(
                        new Error("Ship To must be different from Dispatch From"),
                      );
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <AddressSelect kind="dispatch" placeholder="Select destination address" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="vehicleNo" label="Vehicle No. (optional)">
              <Input
                placeholder="e.g. RJ02AB1234"
                onChange={(e) =>
                  form.setFieldValue(
                    "vehicleNo",
                    e.target.value.toUpperCase().replace(/\s/g, ""),
                  )
                }
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="otherRef" label="Other Reference (optional)">
              <Input />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
