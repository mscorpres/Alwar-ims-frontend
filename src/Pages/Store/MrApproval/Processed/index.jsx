import { useState } from "react";
import { Col, Form, Row } from "antd";
import { EditFilled, EyeFilled } from "@ant-design/icons";
import useLoading from "../../../../hooks/useLoading";
import MyAsyncSelect from "../../../../Components/MyAsyncSelect";
import { imsAxios } from "../../../../axiosInterceptor";
import SingleDatePicker from "../../../../Components/SingleDatePicker";
import MyButton from "../../../../Components/MyButton";
import ToolTipEllipses from "../../../../Components/ToolTipEllipses";
import MyDataTable from "../../../../Components/MyDataTable";
import { useToast } from "../../../../hooks/useToast.js";
import { GridActionsCellItem } from "@mui/x-data-grid";
import ViewMRTransaction from "../../ApprovedTransaction/ViewMRTransaction";
import { downloadCSV } from "../../../../Components/exportToCSV";
import { CommonIcons } from "../../../../Components/TableActions.jsx/TableActions";
import useTransferChallan from "../../MaterialTransfer/RmTransferChallan/useTransferChallan.jsx";

const ProccessedMrRequest = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useLoading();
  const [asyncOptions, setAsyncOptions] = useState([]);
  const [showDetails, setShowDetails] = useState(null);
  const [rows, setRows] = useState([]);
  const [filterForm] = Form.useForm();
  const [isValid, setIsValid] = useState(false);
  // B34 <-> AL challan for items issued against the MR (RM to SF issue)
  const {
    actionColumn: challanActionColumn,
    challanColumn,
    challanModal,
    pdfLoading,
    setEditHsnFor,
  } = useTransferChallan(setRows, { source: "MR" });

  const getUser = async (search) => {
    try {
      setLoading("select", true);
      const response = await imsAxios.post("/backend/fetchAllUser", { search });

      if (response?.success) {
        let arr = response?.data.map((row) => ({
          value: row.id,
          text: row.text,
        }));
        setAsyncOptions(arr);
      }
    } catch (error) {
      showToast(error?.message || "Something went wrong", "error");
    } finally {
      setLoading("select", false);
    }
  };

  const getRows = async () => {
    let values;
    try {
      values = await filterForm.validateFields();
    } catch (error) {
      if (error?.errorFields) {
        setIsValid(true);
        return;
      }
      showToast(error?.message || "Something went wrong", "error");
      return;
    }
    setIsValid(false);
    try {
      setLoading("fetch", true);
      const payload = {
        date: values.date,
        user: values.user?.value,
      };
      const response = await imsAxios.post(
        "/transaction/viewApprovalStatus",
        payload,
      );

      if (response?.success) {
        const arr = response.data.map((row, index) => ({
          id: index + 1,
          requestDate: row.datetime,
          requestId: row.transaction,
          pickLocation: row.location,
          rmQty: row.totalrm,
          // challan fields (useTransferChallan expects `transaction`)
          transaction: row.transaction,
          challan_eligible: row.challan_eligible,
          challan_direction: row.challan_direction,
          challan_no: row.challan_no,
          ewaybill_no: row.ewaybill_no,
          ewaybill_status: row.ewaybill_status,
        }));

        setRows(arr);
      } else {
        showToast(response?.message, "error");
      }
    } catch (error) {
      showToast(error?.message || "Something went wrong", "error");
    } finally {
      setLoading("fetch", false);
    }
  };

  const handleDownload = () => {
    downloadCSV(rows, columns, "MR Approved Requests");
  };
  const actionColumn = {
    field: "actions",
    headerName: "",
    type: "actions",
    width: 20,
    getActions: (params) => [
      ...defaultActions(params),
      ...challanActionColumn.getActions(params),
    ],
  };
  const defaultActions = ({ row }) => [
      // VIEW Icon
      <GridActionsCellItem
        key="view"
        icon={<EyeFilled />}
        showInMenu
        // disabled={disabled}
        label="View"
        onClick={() => {
          setShowDetails(row.requestId);
        }}
      />,
      // HSN codes belong to the challan, so it must be created first
      <GridActionsCellItem
        key="edit-hsn"
        icon={<EditFilled />}
        showInMenu
        disabled={!row.challan_no}
        label="Edit HSN"
        onClick={() => setEditHsnFor(row.challan_no)}
      />,
  ];

  return (
    <Row gutter={0} style={{ padding: 10, height: "100%" }}>
      <Col span={24} style={{marginBottom: 0}}>
        <Form form={filterForm}>
          <Row gutter={10}>
              <Col span={5}>
                <Form.Item
                  name="user"
                  label="User"
                  rules={[{ required: true, message: "" }]}
                >
              <MyAsyncSelect
                selectLoading={loading("select")}
                onBlur={() => setAsyncOptions([])}
                loadOptions={getUser}
                optionsState={asyncOptions}
                labelInValue
                showError={isValid}
                message="Please select a user"
              />
            </Form.Item>
              </Col>
            <Col span={6}>
              <Form.Item
                name="date"
                label="Select Date"
                style={{ marginBottom: 0 }}
                rules={[{ required: true, message: "" }]}
              >
                <SingleDatePicker
                  setDate={(value) => filterForm.setFieldValue("date", value)}
                  showError={isValid}
                  message="Please select a date"
                />
              </Form.Item>
            </Col>

            <Col span={2}>
              <MyButton
                variant="search"
                loading={loading("fetch")}
                onClick={getRows}
              />
            </Col>

            <Col span={2}>
              <CommonIcons action="downloadButton" onClick={handleDownload} />
            </Col>
          </Row>
        </Form>
      </Col>
      <Col span={24} style={{ height: "calc(100% - 60px)", overflowY: "auto" }} >
        <MyDataTable
          loading={loading("fetch") || pdfLoading}
          data={rows}
          columns={[
            actionColumn,
            ...columns.flatMap((c) =>
              c.field === "requestId" ? [c, challanColumn] : [c],
            ),
          ]}
        />
      </Col>
      <ViewMRTransaction
        viewTransaction={showDetails}
        setViewTransaction={setShowDetails}
      />
      {challanModal}
    </Row>
  );
};

export default ProccessedMrRequest;

const columns = [
  {
    headerName: "#",
    field: "id",
    width: 30,
  },
  {
    headerName: "Request Date",
    field: "requestDate",
    minWidth: 150,
    flex: 1,
  },
  {
    headerName: "Request ID",
    field: "requestId",
    minWidth: 150,
    flex: 1,
    renderCell: ({ row }) => (
      <ToolTipEllipses text={row.requestId} copy={true} />
    ),
  },
  {
    headerName: "RM qty",
    field: "rmQty",
    width: 100,
    renderCell: ({ row }) => <ToolTipEllipses text={row.rmQty} />,
  },
  {
    headerName: "Pick Location",
    field: "pickLocation",
    width: 120,
  },
];
