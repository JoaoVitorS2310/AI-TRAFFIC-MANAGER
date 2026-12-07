import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatCents, formatNumber, formatPercent } from "@/lib/format";
import type { ReportSnapshot } from "./aggregate";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: "#1f2430", backgroundColor: "#ffffff" },
  header: { marginBottom: 18 },
  eyebrow: { fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: 1 },
  title: { fontSize: 22, fontFamily: "Helvetica-Bold", marginTop: 4 },
  subtitle: { fontSize: 10, color: "#6b7280", marginTop: 4 },
  demoBanner: {
    backgroundColor: "#fff7ed",
    borderColor: "#f59e0b",
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    marginBottom: 14,
    color: "#92400e",
  },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 12, fontFamily: "Helvetica-Bold", marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: {
    width: "31%",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 4,
    padding: 10,
  },
  cardLabel: { fontSize: 8, color: "#6b7280" },
  cardValue: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 4 },
  cardHint: { fontSize: 8, color: "#6b7280", marginTop: 3 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    paddingVertical: 5,
  },
  muted: { color: "#6b7280" },
  bullet: { marginBottom: 6, paddingLeft: 10 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#9ca3af",
  },
});

function variation(value: number | null) {
  if (value === null) return "sem comparação";
  return `${value > 0 ? "+" : ""}${value.toFixed(1).replace(".", ",")}% vs. período anterior`;
}

export type ReportDocumentProps = {
  snapshot: ReportSnapshot;
  organizationName: string;
  reportType: "WEEKLY" | "MONTHLY";
};

export function ReportDocument({ snapshot, organizationName, reportType }: ReportDocumentProps) {
  const isDemo = snapshot.source === "demo";

  return (
    <Document title="AI Traffic Manager — Relatório" author="AI Traffic Manager">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>{organizationName}</Text>
          <Text style={styles.title}>
            Relatório {reportType === "WEEKLY" ? "semanal" : "mensal"} de tráfego pago
          </Text>
          <Text style={styles.subtitle}>
            Período: {snapshot.period.start} a {snapshot.period.end} · gerado em{" "}
            {new Date(snapshot.generatedAt).toLocaleString("pt-BR")}
          </Text>
        </View>

        {isDemo && (
          <View style={styles.demoBanner}>
            <Text>DEMONSTRAÇÃO: números fictícios, não lidos da Meta Ads.</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Indicadores principais</Text>
          <View style={styles.grid}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Investimento</Text>
              <Text style={styles.cardValue}>{formatCents(snapshot.metrics.spendCents)}</Text>
              <Text style={styles.cardHint}>{variation(snapshot.comparison.spendPct)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Leads</Text>
              <Text style={styles.cardValue}>{formatNumber(snapshot.metrics.leads)}</Text>
              <Text style={styles.cardHint}>{variation(snapshot.comparison.leadsPct)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Custo por lead</Text>
              <Text style={styles.cardValue}>{formatCents(snapshot.metrics.cplCents)}</Text>
              <Text style={styles.cardHint}>{variation(snapshot.comparison.cplPct)}</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>CTR / CPC / CPM</Text>
              <Text style={styles.cardValue}>{formatPercent(snapshot.metrics.ctr)}</Text>
              <Text style={styles.cardHint}>
                {formatCents(Math.round(snapshot.metrics.cpcCents))} /{" "}
                {formatCents(Math.round(snapshot.metrics.cpmCents))}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Campanhas de melhor desempenho</Text>
          {snapshot.bestCampaigns.length === 0 && <Text style={styles.muted}>Sem dados no período.</Text>}
          {snapshot.bestCampaigns.map((campaign, index) => (
            <View key={`best-${index}`} style={styles.row}>
              <Text>{campaign.name}</Text>
              <Text>
                {formatNumber(campaign.leads)} leads · {formatCents(campaign.cplCents)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Campanhas que precisam de atenção</Text>
          {snapshot.attentionCampaigns.length === 0 && <Text style={styles.muted}>Sem dados no período.</Text>}
          {snapshot.attentionCampaigns.map((campaign, index) => (
            <View key={`attention-${index}`} style={styles.row}>
              <Text>{campaign.name}</Text>
              <Text>
                {formatNumber(campaign.leads)} leads · {formatCents(campaign.cplCents)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Feedback dos clientes</Text>
          {snapshot.feedback.length === 0 && <Text style={styles.muted}>Nenhum feedback registrado.</Text>}
          {snapshot.feedback.map((item, index) => (
            <Text key={`feedback-${index}`} style={styles.bullet}>
              • {item.content}
            </Text>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recomendações da IA</Text>
          {snapshot.insights.length === 0 && <Text style={styles.muted}>Nenhuma recomendação salva.</Text>}
          {snapshot.insights.map((insight, index) => (
            <View key={`insight-${index}`} style={{ marginBottom: 8 }}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>{insight.title}</Text>
              <Text>{insight.description}</Text>
              {insight.recommendation ? <Text style={styles.muted}>{insight.recommendation}</Text> : null}
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alterações realizadas</Text>
          {snapshot.changes.length === 0 && <Text style={styles.muted}>Nenhuma alteração executada.</Text>}
          {snapshot.changes.map((change, index) => (
            <View key={`change-${index}`} style={styles.row}>
              <Text>
                {change.actionType} · {change.status}
              </Text>
              <Text style={styles.muted}>{change.approvedBy ?? "—"}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer} fixed>
          <Text>AI Traffic Manager · {isDemo ? "dados de demonstração" : "dados Meta Ads"}</Text>
          <Text
            render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) =>
              `${pageNumber} / ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(props: ReportDocumentProps) {
  return renderToBuffer(<ReportDocument {...props} />);
}
