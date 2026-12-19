package airbnb.ui;

import airbnb.benchmark.BenchmarkRunner;
import airbnb.data.DataLoader;
import airbnb.model.Listing;
import airbnb.strategy.InsertionSortStrategy;
import airbnb.strategy.MergeSortStrategy;
import airbnb.strategy.SortContext;
import airbnb.strategy.SortResult;
import airbnb.strategy.SortStrategy;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.Font;
import java.awt.GridLayout;
import java.nio.file.Path;
import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;
import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JFileChooser;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JProgressBar;
import javax.swing.JScrollPane;
import javax.swing.JSpinner;
import javax.swing.JSplitPane;
import javax.swing.JTabbedPane;
import javax.swing.JTable;
import javax.swing.SpinnerNumberModel;
import javax.swing.SwingConstants;
import javax.swing.SwingWorker;
import javax.swing.table.DefaultTableCellRenderer;
import javax.swing.table.DefaultTableModel;

/**
 * Antarmuka utama aplikasi berbasis Java Swing.
 */
public class MainFrame extends JFrame {

    private final NumberFormat intFmt = NumberFormat.getIntegerInstance(Locale.forLanguageTag("id-ID"));

    private List<Listing> dataset = List.of();
    private List<BenchmarkRunner.Entry> benchmarkResults = List.of();

    // Komponen Header & Status
    private final JLabel lblDatasetStatus = new JLabel("Memuat dataset AB_NYC_2019.csv...");
    private final JProgressBar progressBar = new JProgressBar();
    private final JLabel lblFooterStatus = new JLabel("Siap.");

    // Komponen Tab Sort
    private final JComboBox<String> cbAlgorithm = new JComboBox<>(new String[]{"Merge Sort (Rekursif)", "Insertion Sort (Iteratif)"});
    private final JComboBox<Integer> cbSize = new JComboBox<>(new Integer[]{100, 250, 500, 1000, 2500, 5000, 10000, 50000});
    private final JComboBox<String> cbScenario = new JComboBox<>(new String[]{"best", "average", "worst"});
    private final JSpinner spLimit = new JSpinner(new SpinnerNumberModel(50, 1, 500, 10));
    private final JButton btnRunSort = new JButton("Jalankan Sort");

    private final JLabel lblMetricAlgo = new JLabel("-");
    private final JLabel lblMetricTime = new JLabel("- ms");
    private final JLabel lblMetricComp = new JLabel("-");
    private final JLabel lblMetricSize = new JLabel("-");
    private final DefaultTableModel sortTableModel;

    // Komponen Tab Benchmark
    private final JButton btnRunBenchmark = new JButton("Jalankan Benchmark");
    private final JButton btnExportJson = new JButton("Ekspor JSON");
    private final JComboBox<String> cbChartScenario = new JComboBox<>(new String[]{"all", "best", "average", "worst"});
    private final ChartPanel chartPanel = new ChartPanel();
    private final DefaultTableModel benchTableModel;

    public MainFrame() {
        super("NYC Airbnb Price Sort — Merge Sort vs Insertion Sort (Java Swing)");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(1160, 760);
        setMinimumSize(new Dimension(920, 620));
        setLocationRelativeTo(null);

        sortTableModel = new DefaultTableModel(
                new String[]{"#", "ID", "Nama Listing", "Wilayah", "Neighbourhood", "Tipe Kamar", "Harga ($)"},
                0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        benchTableModel = new DefaultTableModel(
                new String[]{"Algoritma", "Skenario", "Ukuran (n)", "Repeat", "Avg Time (ms)", "Comparisons"},
                0
        ) {
            @Override
            public boolean isCellEditable(int row, int column) {
                return false;
            }
        };

        cbSize.setSelectedItem(1000);
        cbScenario.setSelectedItem("average");
        btnRunSort.setEnabled(false);
        btnRunBenchmark.setEnabled(false);
        btnExportJson.setEnabled(false);

        setLayout(new BorderLayout(0, 0));
        add(createHeaderPanel(), BorderLayout.NORTH);

        JTabbedPane tabs = new JTabbedPane();
        tabs.setFont(new Font("SansSerif", Font.BOLD, 12));
        tabs.addTab("Pengurutan Harga", createSortTab());
        tabs.addTab("Benchmark & Grafik", createBenchmarkTab());
        add(tabs, BorderLayout.CENTER);

        add(createFooterPanel(), BorderLayout.SOUTH);

        wireActions();
        loadDatasetAsync();
    }

    private JPanel createHeaderPanel() {
        JPanel header = new JPanel(new BorderLayout());
        header.setBackground(new Color(24, 52, 92));
        header.setBorder(BorderFactory.createEmptyBorder(14, 20, 14, 20));

        JPanel titleBox = new JPanel(new GridLayout(2, 1, 0, 2));
        titleBox.setOpaque(false);

        JLabel title = new JLabel("Analisis Perbandingan Merge Sort & Insertion Sort");
        title.setForeground(Color.WHITE);
        title.setFont(new Font("SansSerif", Font.BOLD, 18));

        JLabel subtitle = new JLabel("Pengurutan Harga Listing NYC Airbnb (SE-49-01 • Java Swing)");
        subtitle.setForeground(new Color(205, 220, 240));
        subtitle.setFont(new Font("SansSerif", Font.PLAIN, 12));

        titleBox.add(title);
        titleBox.add(subtitle);

        lblDatasetStatus.setForeground(new Color(220, 245, 220));
        lblDatasetStatus.setFont(new Font("SansSerif", Font.PLAIN, 12));

        header.add(titleBox, BorderLayout.WEST);
        header.add(lblDatasetStatus, BorderLayout.EAST);
        return header;
    }

    private JPanel createSortTab() {
        JPanel panel = new JPanel(new BorderLayout(10, 10));
        panel.setBorder(BorderFactory.createEmptyBorder(12, 14, 12, 14));

        // Panel Kontrol
        JPanel controls = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 8));
        controls.setBorder(BorderFactory.createTitledBorder("Parameter Pengurutan"));

        controls.add(new JLabel("Algoritma:"));
        controls.add(cbAlgorithm);
        controls.add(new JLabel("Ukuran (n):"));
        controls.add(cbSize);
        controls.add(new JLabel("Skenario:"));
        controls.add(cbScenario);
        controls.add(new JLabel("Limit Tampil:"));
        controls.add(spLimit);

        btnRunSort.setBackground(new Color(31, 119, 180));
        btnRunSort.setForeground(Color.WHITE);
        btnRunSort.setFocusPainted(false);
        btnRunSort.setFont(new Font("SansSerif", Font.BOLD, 12));
        controls.add(btnRunSort);

        // Kartu Metrik
        JPanel metrics = new JPanel(new GridLayout(1, 4, 10, 0));
        metrics.add(makeMetricCard("Algoritma", lblMetricAlgo, new Color(31, 119, 180)));
        metrics.add(makeMetricCard("Waktu Eksekusi", lblMetricTime, new Color(44, 160, 44)));
        metrics.add(makeMetricCard("Jumlah Perbandingan", lblMetricComp, new Color(214, 39, 40)));
        metrics.add(makeMetricCard("Jumlah Data Diurutkan", lblMetricSize, new Color(110, 80, 160)));

        JPanel top = new JPanel(new BorderLayout(0, 10));
        top.add(controls, BorderLayout.NORTH);
        top.add(metrics, BorderLayout.CENTER);

        // Tabel Hasil
        JTable table = new JTable(sortTableModel);
        table.setRowHeight(24);
        table.setFont(new Font("SansSerif", Font.PLAIN, 12));
        table.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));
        table.getColumnModel().getColumn(0).setPreferredWidth(45);
        table.getColumnModel().getColumn(1).setPreferredWidth(85);
        table.getColumnModel().getColumn(2).setPreferredWidth(340);
        table.getColumnModel().getColumn(3).setPreferredWidth(110);
        table.getColumnModel().getColumn(4).setPreferredWidth(150);
        table.getColumnModel().getColumn(5).setPreferredWidth(130);
        table.getColumnModel().getColumn(6).setPreferredWidth(90);

        DefaultTableCellRenderer rightAlign = new DefaultTableCellRenderer();
        rightAlign.setHorizontalAlignment(SwingConstants.RIGHT);
        table.getColumnModel().getColumn(0).setCellRenderer(rightAlign);
        table.getColumnModel().getColumn(1).setCellRenderer(rightAlign);
        table.getColumnModel().getColumn(6).setCellRenderer(rightAlign);

        JScrollPane scroll = new JScrollPane(table);
        scroll.setBorder(BorderFactory.createTitledBorder("Hasil Listing Termurah (Ascending berdasarkan Price)"));

        panel.add(top, BorderLayout.NORTH);
        panel.add(scroll, BorderLayout.CENTER);
        return panel;
    }

    private JPanel createBenchmarkTab() {
        JPanel panel = new JPanel(new BorderLayout(10, 10));
        panel.setBorder(BorderFactory.createEmptyBorder(12, 14, 12, 14));

        JPanel controls = new JPanel(new FlowLayout(FlowLayout.LEFT, 12, 8));
        controls.setBorder(BorderFactory.createTitledBorder("Kontrol Benchmark (n = 100 s.d. 5000, Best/Average/Worst)"));

        btnRunBenchmark.setBackground(new Color(31, 119, 180));
        btnRunBenchmark.setForeground(Color.WHITE);
        btnRunBenchmark.setFocusPainted(false);
        btnRunBenchmark.setFont(new Font("SansSerif", Font.BOLD, 12));

        controls.add(btnRunBenchmark);
        controls.add(btnExportJson);
        controls.add(new JLabel("Tampilan Grafik:"));
        controls.add(cbChartScenario);

        chartPanel.setPreferredSize(new Dimension(800, 340));

        JTable benchTable = new JTable(benchTableModel);
        benchTable.setRowHeight(22);
        benchTable.setFont(new Font("SansSerif", Font.PLAIN, 12));
        benchTable.getTableHeader().setFont(new Font("SansSerif", Font.BOLD, 12));

        JScrollPane tableScroll = new JScrollPane(benchTable);
        tableScroll.setBorder(BorderFactory.createTitledBorder("Tabel Hasil Benchmark"));

        JSplitPane split = new JSplitPane(JSplitPane.VERTICAL_SPLIT, chartPanel, tableScroll);
        split.setResizeWeight(0.62);
        split.setDividerLocation(360);

        panel.add(controls, BorderLayout.NORTH);
        panel.add(split, BorderLayout.CENTER);
        return panel;
    }

    private JPanel makeMetricCard(String title, JLabel valueLabel, Color accent) {
        JPanel card = new JPanel(new BorderLayout(0, 4));
        card.setBackground(Color.WHITE);
        card.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(0, 4, 0, 0, accent),
                BorderFactory.createEmptyBorder(10, 12, 10, 12)
        ));

        JLabel lblTitle = new JLabel(title);
        lblTitle.setFont(new Font("SansSerif", Font.PLAIN, 11));
        lblTitle.setForeground(new Color(100, 108, 116));

        valueLabel.setFont(new Font("SansSerif", Font.BOLD, 17));
        valueLabel.setForeground(new Color(28, 34, 42));

        card.add(lblTitle, BorderLayout.NORTH);
        card.add(valueLabel, BorderLayout.CENTER);
        return card;
    }

    private JPanel createFooterPanel() {
        JPanel footer = new JPanel(new BorderLayout(10, 0));
        footer.setBorder(BorderFactory.createCompoundBorder(
                BorderFactory.createMatteBorder(1, 0, 0, 0, new Color(215, 220, 226)),
                BorderFactory.createEmptyBorder(6, 14, 6, 14)
        ));
        progressBar.setPreferredSize(new Dimension(220, 16));
        progressBar.setIndeterminate(false);
        footer.add(lblFooterStatus, BorderLayout.CENTER);
        footer.add(progressBar, BorderLayout.EAST);
        return footer;
    }

    private void wireActions() {
        btnRunSort.addActionListener(e -> runSortAsync());
        btnRunBenchmark.addActionListener(e -> runBenchmarkAsync());
        btnExportJson.addActionListener(e -> exportBenchmarkJson());
        cbChartScenario.addActionListener(e ->
                chartPanel.setData(benchmarkResults, (String) cbChartScenario.getSelectedItem())
        );
    }

    private void loadDatasetAsync() {
        setBusy(true, "Memuat dataset src/data/AB_NYC_2019.csv...");

        new SwingWorker<List<Listing>, Void>() {
            @Override
            protected List<Listing> doInBackground() throws Exception {
                return DataLoader.loadCleanDataset();
            }

            @Override
            protected void done() {
                try {
                    dataset = get();
                    lblDatasetStatus.setText("Dataset siap: " + intFmt.format(dataset.size()) + " listing valid");
                    btnRunSort.setEnabled(!dataset.isEmpty());
                    btnRunBenchmark.setEnabled(!dataset.isEmpty());
                    setBusy(false, "Dataset berhasil dimuat (" + intFmt.format(dataset.size()) + " baris).");
                } catch (Exception ex) {
                    lblDatasetStatus.setText("Gagal memuat CSV");
                    setBusy(false, "Error memuat dataset: " + ex.getMessage());
                    JOptionPane.showMessageDialog(
                            MainFrame.this,
                            "Gagal memuat src/data/AB_NYC_2019.csv:\n" + ex.getMessage(),
                            "Error Dataset",
                            JOptionPane.ERROR_MESSAGE
                    );
                }
            }
        }.execute();
    }

    private void runSortAsync() {
        int size = (Integer) cbSize.getSelectedItem();
        String scenario = (String) cbScenario.getSelectedItem();
        int limit = (Integer) spLimit.getValue();
        boolean isMerge = cbAlgorithm.getSelectedIndex() == 0;
        SortStrategy strategy = isMerge ? new MergeSortStrategy() : new InsertionSortStrategy();

        if (!isMerge && size >= 50000) {
            int confirm = JOptionPane.showConfirmDialog(
                    this,
                    "Insertion Sort pada n=50.000 (terutama skenario average/worst) bisa memakan waktu cukup lama.\nLanjutkan?",
                    "Peringatan Waktu Eksekusi",
                    JOptionPane.YES_NO_OPTION,
                    JOptionPane.WARNING_MESSAGE
            );
            if (confirm != JOptionPane.YES_OPTION) {
                return;
            }
        }

        setBusy(true, "Menjalankan " + strategy.getName() + " sort (n=" + intFmt.format(size) + ", " + scenario + ")...");

        new SwingWorker<SortResult, Void>() {
            @Override
            protected SortResult doInBackground() {
                List<Listing> sample = DataLoader.prepareDataset(dataset, size, scenario);
                SortContext context = new SortContext(strategy);
                return context.execute(sample);
            }

            @Override
            protected void done() {
                try {
                    SortResult result = get();
                    lblMetricAlgo.setText(result.algorithm().equals("merge") ? "Merge Sort" : "Insertion Sort");
                    lblMetricTime.setText(String.format(Locale.US, "%.4f ms", result.executionTimeMs()));
                    lblMetricComp.setText(intFmt.format(result.comparisons()));
                    lblMetricSize.setText(intFmt.format(result.sortedData().size()));

                    sortTableModel.setRowCount(0);
                    int maxRows = Math.min(limit, result.sortedData().size());
                    for (int i = 0; i < maxRows; i++) {
                        Listing item = result.sortedData().get(i);
                        sortTableModel.addRow(new Object[]{
                                i + 1,
                                item.id(),
                                item.name(),
                                item.neighbourhoodGroup(),
                                item.neighbourhood(),
                                item.roomType(),
                                "$" + intFmt.format(item.price())
                        });
                    }

                    setBusy(false, String.format(
                            Locale.US,
                            "Selesai: %s | n=%d | %s | %.4f ms | %s perbandingan",
                            result.algorithm(), size, scenario, result.executionTimeMs(), intFmt.format(result.comparisons())
                    ));
                } catch (Exception ex) {
                    setBusy(false, "Error saat mengurutkan: " + ex.getMessage());
                    JOptionPane.showMessageDialog(MainFrame.this, ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
                }
            }
        }.execute();
    }

    private void runBenchmarkAsync() {
        setBusy(true, "Menjalankan benchmark...");

        new SwingWorker<List<BenchmarkRunner.Entry>, String>() {
            @Override
            protected List<BenchmarkRunner.Entry> doInBackground() {
                return BenchmarkRunner.run(dataset, this::publish);
            }

            @Override
            protected void process(List<String> chunks) {
                if (!chunks.isEmpty()) {
                    lblFooterStatus.setText(chunks.get(chunks.size() - 1));
                }
            }

            @Override
            protected void done() {
                try {
                    benchmarkResults = get();
                    benchTableModel.setRowCount(0);
                    for (BenchmarkRunner.Entry e : benchmarkResults) {
                        benchTableModel.addRow(new Object[]{
                                e.algorithm(),
                                e.scenario(),
                                e.size(),
                                e.repeats(),
                                String.format(Locale.US, "%.4f", e.avgExecutionTimeMs()),
                                intFmt.format(e.comparisons())
                        });
                    }
                    chartPanel.setData(benchmarkResults, (String) cbChartScenario.getSelectedItem());
                    btnExportJson.setEnabled(!benchmarkResults.isEmpty());
                    setBusy(false, "Benchmark selesai! " + benchmarkResults.size() + " hasil tercatat.");
                } catch (Exception ex) {
                    setBusy(false, "Benchmark gagal: " + ex.getMessage());
                    JOptionPane.showMessageDialog(MainFrame.this, ex.getMessage(), "Error Benchmark", JOptionPane.ERROR_MESSAGE);
                }
            }
        }.execute();
    }

    private void exportBenchmarkJson() {
        JFileChooser chooser = new JFileChooser();
        chooser.setSelectedFile(Path.of("benchmark_results_java.json").toFile());
        if (chooser.showSaveDialog(this) == JFileChooser.APPROVE_OPTION) {
            Path target = chooser.getSelectedFile().toPath();
            try {
                BenchmarkRunner.exportJson(benchmarkResults, target);
                JOptionPane.showMessageDialog(
                        this,
                        "Berhasil diekspor ke:\n" + target.toAbsolutePath(),
                        "Ekspor Berhasil",
                        JOptionPane.INFORMATION_MESSAGE
                );
            } catch (Exception ex) {
                JOptionPane.showMessageDialog(this, "Gagal ekspor: " + ex.getMessage(), "Error", JOptionPane.ERROR_MESSAGE);
            }
        }
    }

    private void setBusy(boolean busy, String status) {
        progressBar.setIndeterminate(busy);
        lblFooterStatus.setText(status);
        btnRunSort.setEnabled(!busy && !dataset.isEmpty());
        btnRunBenchmark.setEnabled(!busy && !dataset.isEmpty());
    }
}
