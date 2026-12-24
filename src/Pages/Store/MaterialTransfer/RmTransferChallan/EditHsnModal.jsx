import { useEffect, useState } from "react";
import { Input, Modal, Table } from "antd";
import { imsAxios } from "../../../../axiosInterceptor";
import { useToast } from "../../../../hooks/useToast.js";

const isValidHsn = (hsn) => /^(\d{4}|\d{6}|\d{8})$/.test(hsn);

/** Edit the HSN codes of a created challan's items. Open while `challanNo` is set. */
export default function EditHsnModal({ challanNo, onClose }) {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [edited, setEdited] = useState({}); // { [ID]: hsn_code }
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setItems([]);
    setEdited({});
    if (!challanNo) return undefined;

    let ignore = false; // modal closed / other challan opened before the response came
    const fetchItems = async () => {
      try {
        setFetching(true);
        const response = await imsAxios.post("/rmTransferChallan/fetch-items", {
          challan_no: challanNo,
        });
        if (ignore) return;
        if (response?.success) {
          setItems(response.items || []);
        } else {
          showToast(response?.message || "Failed to fetch challan items", "error");
        }
      } catch (error) {
        if (!ignore) showToast("Failed to fetch challan items", "error");
      } finally {
        if (!ignore) setFetching(false);
      }
    };
    fetchItems();
    return () => {
      ignore = true;
    };
  }, [challanNo]);

  const getHsn = (item) => edited[item.ID] ?? String(item.hsn_code ?? "");
  const changedItems = items.filter(
    (item) => getHsn(item) !== String(item.hsn_code ?? ""),
  );

  const handleSave = async () => {
    if (changedItems.some((item) => !isValidHsn(getHsn(item)))) {
      showToast("HSN code must be 4, 6 or 8 digits", "error");
      return;
    }
    try {
      setSaving(true);
      const response = await imsAxios.put("/rmTransferChallan/items/hsn", {
        challan_no: challanNo,
        items: changedItems.map((item) => ({
          ID: item.ID,
          hsn_code: getHsn(item),
        })),
      });
      if (response?.success) {
        showToast(response.message || "HSN codes updated", "success");
        onClose();
      } else {
        showToast(response?.message || "Failed to update HSN codes", "error");
      }
    } catch (error) {
      showToast("Failed to update HSN codes", "error");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { title: "#", width: 50, render: (_, __, index) => index + 1 },
    { title: "Part No.", dataIndex: "part_no", width: 120 },
    { title: "Component", dataIndex: "component_name" },
    {
      title: "HSN Code",
      width: 160,
      render: (_, item) => {
        const hsn = getHsn(item);
        const changed = hsn !== String(item.hsn_code ?? "");
        return (
          <Input
            value={hsn}
            maxLength={8}
            inputMode="numeric"
            disabled={saving}
            status={changed && !isValidHsn(hsn) ? "error" : ""}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              setEdited((prev) => ({ ...prev, [item.ID]: value }));
            }}
          />
        );
      },
    },
  ];

  return (
    <Modal
      open={!!challanNo}
      title={`Edit HSN Codes (${challanNo || ""})`}
      okText="Update"
      onOk={handleSave}
      onCancel={onClose}
      okButtonProps={{ disabled: fetching || !changedItems.length }}
      cancelButtonProps={{ disabled: saving }}
      closable={!saving}
      keyboard={!saving}
      confirmLoading={saving}
      maskClosable={false}
      width={800}
    >
      <Table
        rowKey="ID"
        size="small"
        loading={fetching}
        dataSource={items}
        columns={columns}
        pagination={false}
        scroll={{ y: 400 }}
      />
    </Modal>
  );
}
