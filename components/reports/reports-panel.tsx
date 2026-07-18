"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, FileSpreadsheet, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/lib/hooks/use-toast";
import { useI18n } from "@/components/layout/language-provider";

type ReportType =
  | "completed"
  | "late"
  | "overdue"
  | "department-performance"
  | "monthly-summary"
  | "employee-performance";

const REPORT_TABS: { value: ReportType; label: string }[] = [
  { value: "completed", label: "Completed Tasks" },
  { value: "late", label: "Late Tasks" },
  { value: "overdue", label: "Overdue Tasks" },
  { value: "department-performance", label: "Department Performance" },
  { value: "monthly-summary", label: "Monthly Summary" },
  { value: "employee-performance", label: "Employee Performance" },
];

type ReportRow = Record<string, string | number | null>;

export function ReportsPanel() {
  const { toast } = useToast();
  const { t } = useI18n();
  const [reportType, setReportType] = React.useState<ReportType>("completed");
  const [rows, setRows] = React.useState<ReportRow[]>([]);
  const [loading, setLoading] = React.useState(false);

  const fetchReport = React.useCallback(async (type: ReportType) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/export?type=${type}&format=json`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setRows(Array.isArray(data) ? data : data.data ?? []);
    } catch (err) {
      toast({ title: "Could not load report", description: err instanceof Error ? err.message : undefined, variant: "destructive" });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    fetchReport(reportType);
  }, [reportType, fetchReport]);

  const columns = React.useMemo(() => {
    if (rows.length === 0) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  const isBarChartable = reportType === "department-performance" || reportType === "employee-performance";

  const chartData = React.useMemo(() => {
    if (!isBarChartable || rows.length === 0) return [];
    const nameKey = columns.find((c) => /name|department|owner/i.test(c)) ?? columns[0];
    const rateKey =
      columns.find((c) => /completion.?rate|rate|percent/i.test(c)) ??
      columns.find((c) => /completed/i.test(c)) ??
      columns[1];
    return rows.map((r) => ({
      name: String(r[nameKey] ?? ""),
      value: Number(r[rateKey] ?? 0),
    }));
  }, [rows, columns, isBarChartable]);

  function downloadCsv() {
    window.open(`/api/reports/export?type=${reportType}&format=csv`, "_blank");
  }

  async function downloadExcel() {
    const XLSX = await import("xlsx");
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, reportType.slice(0, 28));
    XLSX.writeFile(workbook, `${reportType}-report.xlsx`);
  }

  async function downloadPdf() {
    const { default: jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF();
    const title = REPORT_TABS.find((r) => r.value === reportType)?.label ?? "Report";
    doc.setFontSize(14);
    doc.text(title, 14, 16);
    doc.setFontSize(9);
    doc.text(`Generated ${new Date().toLocaleString()}`, 14, 22);
    autoTable(doc, {
      startY: 28,
      head: [columns],
      body: rows.map((r) => columns.map((c) => String(r[c] ?? ""))),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [59, 130, 246] },
    });
    doc.save(`${reportType}-report.pdf`);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("reports")}</h1>
        <p className="text-sm text-muted-foreground">Export and analyze plant task performance.</p>
      </div>

      <Tabs value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
        <TabsList className="flex-wrap h-auto">
          {REPORT_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs sm:text-sm">
              {tab.value === "department-performance" ? t("deptPerf") : tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadCsv}>
          <Download className="h-3.5 w-3.5" />
          CSV
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadExcel}>
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Excel
        </Button>
        <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadPdf}>
          <FileText className="h-3.5 w-3.5" />
          PDF
        </Button>
      </div>

      {isBarChartable && chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {reportType === "department-performance"
                ? t("deptPerf")
                : REPORT_TABS.find((r) => r.value === reportType)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--popover))",
                    color: "hsl(var(--popover-foreground))",
                  }}
                />
                <Bar dataKey="value" fill="#3B82F6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card className="p-0">
        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading report...</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">No data for this report.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => (
                  <TableHead key={c}>{c.replace(/_/g, " ")}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((c) => (
                    <TableCell key={c}>{String(row[c] ?? "")}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
