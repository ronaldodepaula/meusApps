<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard Financeiro - Nubank</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.0.0"></script>
</head>
<body>
    <header>
        <div class="container">
            <div class="header-content">
                <div class="logo">
                    <div class="logo-icon">💳</div>
                    <h1>Dashboard Financeiro Nubank</h1>
                </div>
                <div class="header-actions">
                    <button class="btn btn-outline" id="exportBtn">Exportar Relatório</button>
                    <button class="btn btn-primary" id="uploadBtn">Upload de Arquivos</button>
                    <button class="btn btn-secondary" id="clearDataBtn">Limpar Dados</button>
                </div>
            </div>
        </div>
    </header>

    <!-- Modal de Upload -->
    <div class="modal" id="uploadModal">
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title">Upload de Arquivos CSV</div>
                <button class="close-modal">&times;</button>
            </div>
            <div class="modal-body">
                <form id="uploadForm" enctype="multipart/form-data">
                    <div class="form-group">
                        <label for="csvFiles">Selecione os arquivos CSV:</label>
                        <input type="file" id="csvFiles" name="csvFiles[]" multiple accept=".csv" required>
                        <small>Selecione um ou mais arquivos CSV do Nubank. Formato esperado: date,title,amount</small>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Processar Arquivos</button>
                        <button type="button" class="btn btn-outline" onclick="document.getElementById('uploadModal').style.display='none'">Cancelar</button>
                    </div>
                </form>
                <div id="uploadStatus" class="status-message"></div>
            </div>
        </div>
    </div>

    <!-- Modal de Detalhes da Transação -->
    <div class="modal" id="transactionModal">
        <div class="modal-content">
            <div class="modal-header">
                <div class="modal-title">Detalhes da Transação</div>
                <button class="close-modal">&times;</button>
            </div>
            <div class="modal-body" id="transactionDetails">
                <!-- Detalhes serão preenchidos via JavaScript -->
            </div>
        </div>
    </div>

    <!-- Modal de Análise Detalhada -->
    <div class="modal" id="analysisModal">
        <div class="modal-content large-modal">
            <div class="modal-header">
                <div class="modal-title">Análise Detalhada</div>
                <button class="close-modal">&times;</button>
            </div>
            <div class="modal-body" id="analysisContent">
                <!-- Conteúdo será preenchido via JavaScript -->
            </div>
        </div>
    </div>

    <div class="container">
        <!-- Seção de Upload/Status -->
        <div id="dataStatus" class="data-status">
            <div class="status-card">
                <div class="status-icon">📁</div>
                <div class="status-info">
                    <h3>Bem-vindo ao Dashboard Financeiro</h3>
                    <p>Faça upload dos arquivos CSV do Nubank para visualizar análises detalhadas dos seus gastos</p>
                    <ul class="feature-list">
                        <li>📊 Gráficos interativos por categoria e período</li>
                        <li>🔍 Análise detalhada de cada transação</li>
                        <li>🏆 Rankings de estabelecimentos</li>
                        <li>📈 Evolução temporal dos gastos</li>
                        <li>💾 Exportação de relatórios</li>
                    </ul>
                </div>
                <button class="btn btn-primary" id="showUploadBtn">Fazer Upload de Arquivos CSV</button>
            </div>
        </div>

        <!-- Dashboard (inicialmente oculto) -->
        <div id="dashboard" style="display: none;">
            <!-- Cards de Estatísticas Rápidas -->
            <div class="quick-stats">
                <div class="stat-card quick" onclick="dashboard.showAnalysis('overview')">
                    <div class="stat-icon">📈</div>
                    <div class="stat-value" id="totalSpentQuick">R$ 0,00</div>
                    <div class="stat-label">Total Gasto</div>
                </div>
                <div class="stat-card quick" onclick="dashboard.showAnalysis('categories')">
                    <div class="stat-icon">📊</div>
                    <div class="stat-value" id="mainCategoryQuick">-</div>
                    <div class="stat-label">Categoria Principal</div>
                </div>
                <div class="stat-card quick" onclick="dashboard.showAnalysis('timeline')">
                    <div class="stat-icon">📅</div>
                    <div class="stat-value" id="transactionsCount">0</div>
                    <div class="stat-label">Transações</div>
                </div>
                <div class="stat-card quick" onclick="dashboard.showAnalysis('merchants')">
                    <div class="stat-icon">🏪</div>
                    <div class="stat-value" id="merchantsCount">0</div>
                    <div class="stat-label">Estabelecimentos</div>
                </div>
            </div>

            <div class="filters">
                <div class="filter-row">
                    <div class="filter-group">
                        <label for="dateRange">Período</label>
                        <select id="dateRange">
                            <option value="all">Todo o período</option>
                            <option value="last30">Últimos 30 dias</option>
                            <option value="last90">Últimos 90 dias</option>
                            <option value="last365">Últimos 12 meses</option>
                            <option value="custom">Personalizado</option>
                        </select>
                    </div>
                    <div class="filter-group" id="customDateRange" style="display: none;">
                        <label for="startDate">Data inicial</label>
                        <input type="date" id="startDate">
                    </div>
                    <div class="filter-group" id="customDateRangeEnd" style="display: none;">
                        <label for="endDate">Data final</label>
                        <input type="date" id="endDate">
                    </div>
                    <div class="filter-group">
                        <label for="categoryFilter">Categoria</label>
                        <select id="categoryFilter">
                            <option value="all">Todas as categorias</option>
                        </select>
                    </div>
                    <div class="filter-group">
                        <label for="merchantFilter">Estabelecimento</label>
                        <select id="merchantFilter">
                            <option value="all">Todos os estabelecimentos</option>
                        </select>
                    </div>
                    <div class="filter-group">
                        <label for="amountFilter">Valor</label>
                        <select id="amountFilter">
                            <option value="all">Todos os valores</option>
                            <option value="0-50">Até R$ 50</option>
                            <option value="50-100">R$ 50 - R$ 100</option>
                            <option value="100-500">R$ 100 - R$ 500</option>
                            <option value="500+">Acima de R$ 500</option>
                        </select>
                    </div>
                </div>
                <div class="filter-actions">
                    <button class="btn btn-outline" id="resetFilters">Limpar Filtros</button>
                    <button class="btn btn-primary" id="applyFilters">Aplicar Filtros</button>
                </div>
            </div>

            <div class="dashboard-grid">
                <!-- Gráfico de Categorias -->
                <div class="card chart-card">
                    <div class="card-header">
                        <div class="card-title">Distribuição por Categoria</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('categories')" title="Ver detalhes">🔍</button>
                        </div>
                    </div>
                    <div class="chart-container">
                        <canvas id="categoryChart"></canvas>
                    </div>
                </div>

                <!-- Evolução Temporal -->
                <div class="card chart-card">
                    <div class="card-header">
                        <div class="card-title">Evolução de Gastos</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('timeline')" title="Ver detalhes">🔍</button>
                        </div>
                    </div>
                    <div class="chart-container">
                        <canvas id="timelineChart"></canvas>
                    </div>
                </div>

                <!-- Top Estabelecimentos -->
                <div class="card">
                    <div class="card-header">
                        <div class="card-title">Top Estabelecimentos</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('merchants')" title="Ver detalhes">🔍</button>
                        </div>
                    </div>
                    <div class="tabs">
                        <div class="tab active" data-tab="topSpenders">Por Valor</div>
                        <div class="tab" data-tab="frequent">Por Frequência</div>
                    </div>
                    <div class="tab-content active" id="topSpenders">
                        <div id="topSpendersList" class="ranking-list"></div>
                    </div>
                    <div class="tab-content" id="frequent">
                        <div id="frequentList" class="ranking-list"></div>
                    </div>
                </div>

                <!-- Transações Recentes -->
                <div class="card">
                    <div class="card-header">
                        <div class="card-title">Transações Recentes</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('transactions')" title="Ver todas">📋</button>
                        </div>
                    </div>
                    <div class="table-container">
                        <table id="recentTransactions">
                            <thead>
                                <tr>
                                    <th>Data</th>
                                    <th>Descrição</th>
                                    <th>Valor</th>
                                    <th>Categoria</th>
                                </tr>
                            </thead>
                            <tbody></tbody>
                        </table>
                    </div>
                </div>

                <!-- Gastos por Mês -->
                <div class="card chart-card">
                    <div class="card-header">
                        <div class="card-title">Gastos Mensais</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('monthly')" title="Ver detalhes">🔍</button>
                        </div>
                    </div>
                    <div class="chart-container">
                        <canvas id="monthlyChart"></canvas>
                    </div>
                </div>

                <!-- Comparativo Receitas vs Despesas -->
                <div class="card chart-card">
                    <div class="card-header">
                        <div class="card-title">Receitas vs Despesas</div>
                        <div class="card-actions">
                            <button class="btn-icon" onclick="dashboard.showAnalysis('balance')" title="Ver detalhes">🔍</button>
                        </div>
                    </div>
                    <div class="chart-container">
                        <canvas id="balanceChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- Seção de Análises Detalhadas -->
            <div class="detailed-analysis">
                <div class="section-header">
                    <h2>Análises Detalhadas</h2>
                    <p>Clique em qualquer card ou gráfico para ver análises mais detalhadas</p>
                </div>
                
                <div class="analysis-grid">
                    <div class="analysis-card" onclick="dashboard.showAnalysis('categories')">
                        <div class="analysis-icon">📊</div>
                        <h3>Análise por Categoria</h3>
                        <p>Detalhamento completo dos gastos por categoria com comparações e tendências</p>
                    </div>
                    
                    <div class="analysis-card" onclick="dashboard.showAnalysis('merchants')">
                        <div class="analysis-icon">🏪</div>
                        <h3>Análise por Estabelecimento</h3>
                        <p>Rankings detalhados e histórico de compras por estabelecimento</p>
                    </div>
                    
                    <div class="analysis-card" onclick="dashboard.showAnalysis('timeline')">
                        <div class="analysis-icon">📈</div>
                        <h3>Evolução Temporal</h3>
                        <p>Análise da evolução dos gastos ao longo do tempo com identificação de tendências</p>
                    </div>
                    
                    <div class="analysis-card" onclick="dashboard.showAnalysis('transactions')">
                        <div class="analysis-icon">💳</div>
                        <h3>Todas as Transações</h3>
                        <p>Lista completa de todas as transações com filtros avançados</p>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="dashboard.js"></script>
</body>
</html>