package airbnb.ui;

import airbnb.benchmark.BenchmarkRunner;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import javax.swing.JPanel;

/**
 * Panel grafik garis kustom berbasis Graphics2D untuk membandingkan running time
 * Merge Sort vs Insertion Sort.
 */
public class ChartPanel extends JPanel {

    private static final Color COLOR_MERGE = new Color(31, 119, 180);
    private static final Color COLOR_INSERTION = new Color(214, 39, 40);
    private static final Color COLOR_GRID = new Color(225, 228, 232);
    private static final Color COLOR_AXIS = new Color(80, 88, 96);

    private List<BenchmarkRunner.Entry> entries = List.of();
    private String selectedScenario = "all"; // "all", "best", "average", "worst"

    public ChartPanel() {
        setBackground(Color.WHITE);
    }

    public void setData(List<BenchmarkRunner.Entry> entries, String scenario) {
        this.entries = entries == null ? List.of() : entries;
        this.selectedScenario = scenario == null ? "all" : scenario;
        repaint();
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2 = (Graphics2D) g.create();
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);

        int w = getWidth();
        int h = getHeight();

        if (entries.isEmpty()) {
            g2.setColor(new Color(120, 128, 136));
            g2.setFont(new Font("SansSerif", Font.PLAIN, 14));
            String msg = "Belum ada data benchmark. Klik 'Jalankan Benchmark' untuk melihat grafik.";
            FontMetrics fm = g2.getFontMetrics();
            g2.drawString(msg, (w - fm.stringWidth(msg)) / 2, h / 2);
            g2.dispose();
            return;
        }

        if ("all".equals(selectedScenario)) {
            String[] scenarios = {"best", "average", "worst"};
            int gap = 16;
            int panelW = (w - gap * 4) / 3;
            int top = 36;
            int panelH = h - top - 14;

            g2.setColor(new Color(30, 35, 42));
            g2.setFont(new Font("SansSerif", Font.BOLD, 14));
            String mainTitle = "Perbandingan Running Time: Merge Sort vs Insertion Sort (ms)";
            FontMetrics fm = g2.getFontMetrics();
            g2.drawString(mainTitle, (w - fm.stringWidth(mainTitle)) / 2, 22);

            for (int i = 0; i < scenarios.length; i++) {
                int x = gap + i * (panelW + gap);
                drawSingleChart(g2, x, top, panelW, panelH, scenarios[i]);
            }
        } else {
            drawSingleChart(g2, 24, 16, w - 48, h - 32, selectedScenario);
        }

        g2.dispose();
    }

    private void drawSingleChart(Graphics2D g2, int ox, int oy, int width, int height, String scenario) {
        List<BenchmarkRunner.Entry> mergePts = filterAndSort("merge", scenario);
        List<BenchmarkRunner.Entry> insPts = filterAndSort("insertion", scenario);

        int padLeft = 58;
        int padRight = 20;
        int padTop = 44;
        int padBottom = 46;

        int plotX = ox + padLeft;
        int plotY = oy + padTop;
        int plotW = Math.max(40, width - padLeft - padRight);
        int plotH = Math.max(40, height - padTop - padBottom);

        // Bingkai kartu
        g2.setColor(new Color(250, 251, 252));
        g2.fillRoundRect(ox, oy, width, height, 10, 10);
        g2.setColor(new Color(220, 224, 230));
        g2.drawRoundRect(ox, oy, width, height, 10, 10);

        // Judul skenario
        String title = switch (scenario) {
            case "best" -> "Best Case (95% terurut)";
            case "average" -> "Average Case (Acak)";
            case "worst" -> "Worst Case (Terbalik)";
            default -> scenario;
        };
        g2.setColor(new Color(30, 35, 42));
        g2.setFont(new Font("SansSerif", Font.BOLD, 12));
        FontMetrics fmTitle = g2.getFontMetrics();
        g2.drawString(title, ox + (width - fmTitle.stringWidth(title)) / 2, oy + 20);

        // Legenda
        int legY = oy + 34;
        g2.setFont(new Font("SansSerif", Font.PLAIN, 11));
        int legX = ox + (width - 180) / 2;
        g2.setColor(COLOR_MERGE);
        g2.fillRect(legX, legY - 7, 12, 4);
        g2.setColor(COLOR_AXIS);
        g2.drawString("Merge Sort", legX + 16, legY - 1);
        g2.setColor(COLOR_INSERTION);
        g2.fillRect(legX + 90, legY - 7, 12, 4);
        g2.setColor(COLOR_AXIS);
        g2.drawString("Insertion Sort", legX + 106, legY - 1);

        // Cari rentang sumbu X dan Y
        int maxSize = 1;
        double maxTime = 0.1;
        for (BenchmarkRunner.Entry e : mergePts) {
            maxSize = Math.max(maxSize, e.size());
            maxTime = Math.max(maxTime, e.avgExecutionTimeMs());
        }
        for (BenchmarkRunner.Entry e : insPts) {
            maxSize = Math.max(maxSize, e.size());
            maxTime = Math.max(maxTime, e.avgExecutionTimeMs());
        }
        maxTime *= 1.12;

        // Grid Y
        int ticks = 5;
        g2.setFont(new Font("SansSerif", Font.PLAIN, 10));
        for (int i = 0; i <= ticks; i++) {
            double frac = (double) i / ticks;
            int y = plotY + plotH - (int) Math.round(frac * plotH);
            g2.setColor(COLOR_GRID);
            g2.drawLine(plotX, y, plotX + plotW, y);
            g2.setColor(COLOR_AXIS);
            String label = String.format("%.2f", maxTime * frac);
            int lw = g2.getFontMetrics().stringWidth(label);
            g2.drawString(label, plotX - lw - 6, y + 4);
        }

        // Grid X
        int[] xSizes = BenchmarkRunner.SIZES;
        for (int s : xSizes) {
            if (s > maxSize) continue;
            int x = plotX + (int) Math.round(((double) s / maxSize) * plotW);
            g2.setColor(COLOR_GRID);
            g2.drawLine(x, plotY, x, plotY + plotH);
            if (width >= 360 || s == 1000 || s == 2500 || s == 5000 || s == 100) {
                g2.setColor(COLOR_AXIS);
                String lbl = String.valueOf(s);
                int lw = g2.getFontMetrics().stringWidth(lbl);
                g2.drawString(lbl, x - lw / 2, plotY + plotH + 15);
            }
        }

        // Sumbu utama
        g2.setColor(COLOR_AXIS);
        g2.drawLine(plotX, plotY, plotX, plotY + plotH);
        g2.drawLine(plotX, plotY + plotH, plotX + plotW, plotY + plotH);

        // Label sumbu X
        String xLabel = "Ukuran data (n)";
        int xw = g2.getFontMetrics().stringWidth(xLabel);
        g2.drawString(xLabel, plotX + (plotW - xw) / 2, plotY + plotH + 34);

        // Gambar garis data
        drawSeries(g2, mergePts, maxSize, maxTime, plotX, plotY, plotW, plotH, COLOR_MERGE);
        drawSeries(g2, insPts, maxSize, maxTime, plotX, plotY, plotW, plotH, COLOR_INSERTION);
    }

    private void drawSeries(Graphics2D g2, List<BenchmarkRunner.Entry> pts,
                            int maxSize, double maxTime,
                            int plotX, int plotY, int plotW, int plotH, Color color) {
        if (pts.isEmpty()) return;

        int[] xs = new int[pts.size()];
        int[] ys = new int[pts.size()];
        for (int i = 0; i < pts.size(); i++) {
            BenchmarkRunner.Entry e = pts.get(i);
            xs[i] = plotX + (int) Math.round(((double) e.size() / maxSize) * plotW);
            ys[i] = plotY + plotH - (int) Math.round((e.avgExecutionTimeMs() / maxTime) * plotH);
        }

        g2.setColor(color);
        g2.setStroke(new BasicStroke(2.2f));
        for (int i = 0; i < pts.size() - 1; i++) {
            g2.drawLine(xs[i], ys[i], xs[i + 1], ys[i + 1]);
        }

        for (int i = 0; i < pts.size(); i++) {
            g2.fillOval(xs[i] - 4, ys[i] - 4, 8, 8);
            g2.setColor(Color.WHITE);
            g2.fillOval(xs[i] - 2, ys[i] - 2, 4, 4);
            g2.setColor(color);
        }
    }

    private List<BenchmarkRunner.Entry> filterAndSort(String algorithm, String scenario) {
        List<BenchmarkRunner.Entry> list = new ArrayList<>();
        for (BenchmarkRunner.Entry e : entries) {
            if (e.algorithm().equals(algorithm) && e.scenario().equals(scenario)) {
                list.add(e);
            }
        }
        list.sort(Comparator.comparingInt(BenchmarkRunner.Entry::size));
        return list;
    }
}
