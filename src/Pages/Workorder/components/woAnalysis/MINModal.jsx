import {
  Card,
  Col,
  Drawer,
  Form,
  Input,
  Modal,
  Row,
  Typography,
} from "antd";
import {
  createMIN,
  getWorkOrderDetails,
  getWorkOrderForMIN,
} from "../api";
import { useEffect, useRef, useState } from "react";
import MySelect from "../../../../Components/MySelect";
import Loading from "../../../../Components/Loading";
import WODetailsCard from "./WODetailsCard";
import SingleDatePicker from "../../../../Components/SingleDatePicker";
import FormTable2 from "../../../../Components/FormTable2";
import TaxDetails from "./TaxDetails";
import ToolTipEllipses from "../../../../Components/ToolTipEllipses";
import FileUpload from "../../../../Components/FileUpload";
import MyButton from "../../../../Components/MyButton";
import { uploadMinInvoice } from "../../../../api/store/material-in";
import NavFooter from "../../../../Components/NavFooter";
import { imsAxios } from "../../../../axiosInterceptor";
import { useToast } from "../../../../hooks/useToast.js";
import MyAsyncSelect from "../../../../Components/MyAsyncSelect";
import Field from "../../../../Components/Field.jsx";

const MINModal = ({ showView, setShowView, getRows }) => {
  const { showToast } = useToast();
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(false);
  const [minForm] = Form.useForm();
  const gstType = Form.useWatch("gstType", minForm);
  const components = Form.useWatch("components", minForm);
  const [documents, setDocuments] = useState([]);
  const lastUploadRef = useRef(null);
  // changing the key remounts FileUpload, clearing its internal file list
  const [uploadKey, setUploadKey] = useState(0);
  const tableContainerRef = useRef(null);
  const [asyncOptions, setAsyncOptions] = useState([]);
  const [isValid, setIsValid] = useState(false);
  //
  //
  const getDetails = async (id, woId, sku) => {
    try {
      setLoading("fetch");
      minForm.setFieldValue("components", []);
      const { details } = await getWorkOrderForMIN(id, woId, false);
      const { components } = await getWorkOrderDetails(id, woId, sku);
      setLoading(false);
      setDetails(details);
      minForm.setFieldValue("components", components);
      minForm.setFieldValue("gstType", "L");
    } catch (error) {
      showToast(error.message || "Something went wrong", "error");
    }
  };

  const hasIncompleteRow = (rows) =>
    (rows || []).some((r) => !r.qty || !r.hsn || !r.location);

  const validateHandler = async () => {
    let values;
    try {
      values = await minForm.validateFields();
    } catch (error) {
      setIsValid(true);
      return;
    }
    if (hasIncompleteRow(components)) {
      setIsValid(true);
      return;
    }
    setIsValid(false);
    if (!documents.length) {
      showToast("Please upload a Document", "error");
      return;
    }
    if (documents.some((doc) => doc.status !== "success")) {
      showToast("Please upload or remove the pending documents", "error");
      return;
    }
    Modal.confirm({
      title: "Submit MIN",
      content: "Are you sure you want to submit this MIN",
      onOk: () => submitHandler(values),
      okText: "Submit",
    });
  };
  const validForSubmit = () => {
    const arr =
      components?.map((comp) => {
        if (comp.qty) {
          return true;
        }
      }) ?? [];
    if (arr.filter((row) => row !== undefined)[0]) {
      return true;
    }
  };
  const submitHandler = async (values) => {
    setLoading("submit");
    try {
      const attachment = await getAttachment();
      const response = await createMIN(values, showView, attachment);
      // createMIN shows the API message; keep the form open if it failed
      if (response?.success) {
        closeDrawer();
        getRows();
      }
    } catch (error) {
      showToast(error?.message || "Something went wrong", "error");
    } finally {
      setLoading(false);
    }
  };

  const uploadDocuments = async (files) => {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const response = await uploadMinInvoice(formData);
    if (!response?.success) {
      throw new Error(response?.message || "Upload Document failed");
    }
    lastUploadRef.current = { files, attachment: response.data };
    return response;
  };

  const handleUploadBatch = async (files) => {
    const response = await uploadDocuments(files);
    showToast(response.message || "Upload Document success", "success");
    return response;
  };

  // One upload request returns one attachment value for all of its files. If the
  // list no longer matches the last request (files added later, removed or
  // replaced), send the current files again so the value covers exactly those.
  const getAttachment = async () => {
    const files = documents.map((doc) => doc.file);
    const last = lastUploadRef.current;
    const isCurrent =
      last?.files.length === files.length &&
      files.every((file) => last.files.includes(file));
    if (isCurrent) return last.attachment;
    const response = await uploadDocuments(files);
    return response.data;
  };

  const closeDrawer = () => {
    minForm.resetFields();
    setIsValid(false);
    setDocuments([]);
    lastUploadRef.current = null;
    setUploadKey((key) => key + 1);
    setShowView(false);
  };
  const getLocatonOptions = async (search) => {
    setLoading("select");
    const response = await imsAxios.post("/backend/fetchLocation", {
      searchTerm: search,
    });
    getData(response);
  };
  const getData = (response) => {
    const { data } = response;

    if (response?.success) {
      const arr = data.map((row) => ({
        text: row.text,
        value: row.id,
      }));

      setAsyncOptions(arr);
    }
  };
  useEffect(() => {
    if (showView) {
      getDetails(showView.subjectId, showView.woId, showView.sku);
  
    }
  }, [showView]);
  const locationColumn = {
    headerName: "Location",
    name: "location",
    width: 150,
    field: () => (
      //  <MySelect options={locationOptions} />,
      <Field
        attr="required | Please select a Location!"
        showValidation={isValid}
      >
        <MyAsyncSelect
          onBlur={() => setAsyncOptions([])}
          loadOptions={getLocatonOptions}
          optionsState={asyncOptions}
          selectLoading={loading === "select"}
        />
      </Field>
    ),
  };

  const calculation = (fieldName, watchValues) => {
    const { qty, rate, gstRate } = watchValues;
    const value = +Number(qty ?? 0) * +Number(rate ?? 0).toFixed(3);
    const gstAmount = (+Number(value).toFixed(3) * +Number(gstRate)) / 100;
    let cgst = 0,
      igst = 0,
      sgst = 0;

    if (gstType === "L" && gstRate) {
      cgst = gstAmount / 2;
      sgst = gstAmount / 2;
      igst = undefined;
    } else if (gstType === "I" && gstRate) {
      igst = gstAmount;
      cgst = undefined;
      sgst = undefined;
    }
    minForm.setFieldValue(
      ["components", fieldName, "value"],
      +Number(value).toFixed(3)
    );
    minForm.setFieldValue(
      ["components", fieldName, "cgst"],
      +Number(cgst).toFixed(3)
    );
    minForm.setFieldValue(
      ["components", fieldName, "sgst"],
      +Number(sgst).toFixed(3)
    );
    minForm.setFieldValue(
      ["components", fieldName, "igst"],
      +Number(igst).toFixed(3)
    );
  };
  const cgstTotal = isNaN(getArrSum(components, "cgst"))
    ? 0
    : getArrSum(components, "cgst");
  const sgstTotal = isNaN(getArrSum(components, "sgst"))
    ? 0
    : getArrSum(components, "sgst");
  const igstTotal = isNaN(getArrSum(components, "igst"))
    ? 0
    : getArrSum(components, "igst");
  const valueTotal = isNaN(getArrSum(components, "value"))
    ? 0
    : getArrSum(components, "value");

  const taxSummary = [
    {
      title: "Value Before Tax",
      description: valueTotal,
    },
    {
      title: "CGST",
      description: cgstTotal,
      hidden: gstType === "I",
    },
    {
      title: "SGST",
      description: sgstTotal,
      hidden: gstType === "I",
    },
    {
      title: "IGST",
      description: igstTotal,
      hidden: gstType === "L",
    },
    {
      title: "Value After Tax",
      description: valueTotal + cgstTotal + sgstTotal + igstTotal,
    },
  ];

  return (
    <Drawer
      title={`MIN | ${details?.woId ?? ""}`}
      placement="right"
      onClose={closeDrawer}
      styles={{
        body: {
          padding: 5,
        },
      }}
      open={showView}
      width="100%"
    >
      {loading === "fetch" && <Loading />}
      <Form layout="vertical" form={minForm} style={{ height: "100%" }}>
        <Row gutter={6} style={{ height: "95%", overflow: "hidden" }}>
          <Col span={4} style={{ height: "100%", overflowY: "scroll" }}>
            <Row gutter={[0, 6]}>
              <Col span={24}>
                <Card size="small">
                  <Form.Item name="gstType" label="GST Type">
                    <MySelect options={gstTypeOptions} />
                  </Form.Item>
                  <Form.Item
                    name="invoiceId"
                    label="Doc ID"
                    rules={[
                      {
                        required: true,
                        message: "",
                      },
                    ]}
                  >
                    <Field
                      attr="required | Please select doc id!"
                      showValidation={isValid}
                    >
                      <Input />
                    </Field>
                  </Form.Item>
                  <Form.Item
                    name="docDate"
                    label="Doc Date"
                    rules={[
                      {
                        required: true,
                        message: "",
                      },
                    ]}
                  >
                    <SingleDatePicker
                      setDate={(value) =>
                        minForm.setFieldValue("docDate", value)
                      }
                      showError={isValid}
                      message="Please select doc Date!"
                    />
                  </Form.Item>
                  <Form.Item
                    name="eway"
                    label="E-way bill"
                    // rules={rules.docDate}
                  >
                    <Input />
                  </Form.Item>
                  <Row justify="start">
                    <FileUpload
                      key={uploadKey}
                      accept="image/*,.pdf"
                      multiple
                      maxFiles={3}
                      maxFileSize={5 * 1024 * 1024}
                      title="Documents"
                      getContainer={() => tableContainerRef.current}
                      onUpload={(file) => handleUploadBatch([file])}
                      onUploadBatch={handleUploadBatch}
                      onChange={setDocuments}
                    >
                      <MyButton
                        variant="upload"
                        text={`Upload Documents${
                          documents.length ? ` (${documents.length})` : ""
                        }`}
                      />
                    </FileUpload>
                  </Row>
                </Card>
              </Col>
              <Col span={24}>
                <TaxDetails
                  title="
                Tax Summary"
                  summary={taxSummary}
                />
              </Col>
              <WODetailsCard details={details} />
            </Row>
          </Col>
          <Col span={20} style={{ height: "100%", overflow: "hidden" }}>
            <div
              ref={tableContainerRef}
              style={{ height: "100%", overflow: "hidden", display: "flex" }}
            >
              <div style={{ flex: 1, minWidth: 0, height: "100%" }}>
                <FormTable2
                  removableRows={true}
                  allowFirstRowRemove={true}
                  nonRemovableColumns={1}
                  columns={[...componentsItems(gstType, isValid), locationColumn]}
                  listName="components"
                  watchKeys={["rate", "qty", "gstRate"]}
                  nonListWatchKeys={["gstType"]}
                  componentRequiredRef={["qty"]}
                  form={minForm}
                  calculation={calculation}
                  rules={listRules}
                  height="100%"
                />
              </div>
            </div>
            {/* </Card> */}
          </Col>
        </Row>
      </Form>
      <NavFooter
        disabled={!validForSubmit()}
        loading={loading === "submit"}
        type="primary"
        resetFunction={closeDrawer}
        submitFunction={validateHandler}
        nextLabel="Submit"
      />
    </Drawer>
  );
};

export default MINModal;

const componentsItems = (gstType, isValid) => [
  {
    headerName: "#",
    name: "",
    width: 30,
    field: (_, index) => (
      <Typography.Text type="secondary">{index + 1}.</Typography.Text>
    ),
  },
  {
    headerName: "Component",
    name: "component",
    width: 250,
    flex: true,
    flexStart: true,
    field: (row) => <ToolTipEllipses text={row.component} />,
  },
  {
    headerName: "Part Code",
    name: "partCode",
    width: 150,
    flexStart: true,
    field: (row) => <ToolTipEllipses text={row.partCode} />,
  },
  {
    headerName: "Secondary Part Code",
    name: "partCode",
    width: 150,
    flexStart: true,
    field: (row) => <ToolTipEllipses text={row.newPartCode} />,
  },
  {
    headerName: "Qty",
    name: "qty",
    width: 100,
    field: () => (
      <Field attr="required | Please enter MIN Qty!" showValidation={isValid} treatZeroAsEmpty>
        <Input />
      </Field>
    ),
  },
  {
    headerName: "Rate",
    name: "rate",
    width: 100,
    field: () => <Input />,
  },
  {
    headerName: "Value",
    name: "value",
    width: 150,
    field: () => <Input disabled />,
  },
  {
    headerName: "GST %",
    name: "gstRate",
    width: 100,
    field: () => <MySelect options={gstRateOptions} />,
  },
  {
    headerName: "CGST",
    name: "cgst",
    width: 100,
    conditional: true,
    condition: () => gstType === "L",
    field: () => <Input disabled />,
  },
  {
    headerName: "SGST",
    name: "sgst",
    width: 100,
    conditional: true,
    condition: () => gstType === "L",
    field: () => <Input disabled />,
  },
  {
    headerName: "IGST",
    name: "igst",
    width: 100,
    conditional: true,
    condition: () => gstType === "I",
    field: () => <Input disabled />,
  },

  {
    headerName: "HSN Code",
    name: "hsn",
    width: 150,
    field: () => (
      <Field attr="required | Please enter a HSN code!" showValidation={isValid}>
        <Input />
      </Field>
    ),
  },
  {
    headerName: "Remark",
    name: "remark",
    width: 150,
    field: () => <Input.TextArea />,
  },
];
const gstTypeOptions = [
  {
    text: "Local",
    value: "L",
  },
  {
    text: "Interstate",
    value: "I",
  },
];

const gstRateOptions = [
  {
    text: "5%",
    value: 5,
  },
  {
    text: "12%",
    value: 12,
  },
  {
    text: "18%",
    value: 18,
  },
  {
    text: "28%",
    value: 28,
  },
];

const getArrSum = (list, key) => {
  const arr = list?.map((row) => row[key]);
  // console.log(arr);
  return arr?.reduce((a, b) => a + (+Number(b || 0).toFixed(2)), 0);
};


const listRules = {
  hsn: [
    {
      required: true,
      message: "Please enter a HSN code!",
    },
  ],
  location: [
    {
      required: true,
      message: "Please select a Location!",
    },
  ],
  qty: [
    {
      required: true,
      message: "Please enter MIN Qty!",
    },
  ],
  file: [
    {
      required: true,
      message: "Please select document!",
    },
  ],
  docDate: [
    {
      required: true,
      message: "Please select doc Date!",
    },
  ],
  invoiceId: [
    {
      required: true,
      message: "Please select doc id!",
    },
  ],
};
