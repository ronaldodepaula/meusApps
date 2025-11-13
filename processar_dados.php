<?php
// processar_dados.php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Configurações
$uploadDir = __DIR__ . '/uploads/';
$maxFileSize = 5 * 1024 * 1024; // 5MB

// Criar diretório de uploads se não existir
if (!file_exists($uploadDir)) {
    if (!mkdir($uploadDir, 0777, true)) {
        echo json_encode(['success' => false, 'message' => 'Erro ao criar diretório de uploads']);
        exit;
    }
}

// Função para classificar transações por categoria
function classificarTransacao($titulo, $valor) {
    $titulo = strtolower(trim($titulo));
    
    // Receitas
    if ($valor < 0) {
        return 'Receita';
    }
    
    // Categorias baseadas em palavras-chave
    $categorias = [
        'Mercado' => ['mercado', 'supermercado', 'atacadista', 'assai', 'cometa', 'macedo', 'compras', 'superm', 'mercadinho', 'mercantil', 'super', 'extra', 'padaria', 'sacolão', 'hortifruti'],
        'Alimentação' => ['restaurante', 'lanches', 'lanchonete', 'acai', 'cafe', 'sorvete', 'hamburguer', 'pizza', 'pastel', 'churrascaria', 'salgados', 'doces', 'alimentacao', 'alimento', 'comida', 'lanchonete', 'restaurante', 'delivery', 'ifood', 'bakery', 'confeitaria'],
        'Transporte' => ['posto', 'combustivel', 'uber', '99', 'estacionamento', 'taxi', 'onibus', 'metro', 'transporte', 'auto', 'carro', 'moto', 'viagem', 'pedágio', 'auto', 'mobilidade', 'bilhete', 'passagem'],
        'Serviços' => ['netflix', 'spotify', 'google', 'amazon', 'microsoft', 'claro', 'telefonia', 'internet', 'assinatura', 'servico', 'conserto', 'manutencao', 'ana kauane', 'evando lima', 'jose', 'maria', 'antonio', 'operadora', 'telefone', 'financiamento', 'parcela', 'fatura'],
        'Saúde' => ['farmacia', 'drogaria', 'remedio', 'medicamento', 'hospital', 'clinica', 'medico', 'dentista', 'saude', 'farmacia', 'drogasil', 'droga', 'laboratório', 'exame', 'consulta'],
        'Entretenimento' => ['cinema', 'show', 'teatro', 'parque', 'diversao', 'lazer', 'jogo', 'game', 'entretenimento', 'streaming', 'filme', 'série', 'hobby'],
        'Compras' => ['loja', 'americanas', 'riachuelo', 'shopping', 'centro comercial', 'ecommerce', 'online', 'virtual', 'magazine', 'departamento', 'varejo'],
        'Educação' => ['livraria', 'curso', 'escola', 'universidade', 'faculdade', 'material', 'educacao', 'aprendizado', 'livro', 'didático', 'ensino'],
        'Casa' => ['construcao', 'material construcao', 'moveis', 'decoracao', 'eletrodomestico', 'utilidades', 'casa', 'lar', 'imobiliária', 'aluguel', 'condomínio', 'reforma'],
        'Vestuário' => ['roupa', 'calcado', 'acessorio', 'moda', 'vestuario', 'vestir', 'camiseta', 'calça', 'sapato', 'bolsa', 'bijuteria'],
        'Beleza' => ['cosmetico', 'perfumaria', 'salão', 'beleza', 'estetica', 'spa', 'cabeleireiro', 'unha', 'estética', 'tratamento'],
        'Outros' => ['outros', 'diversos', 'variados', 'despesa', 'gasto']
    ];
    
    foreach ($categorias as $categoria => $palavrasChave) {
        foreach ($palavrasChave as $palavra) {
            if (strpos($titulo, $palavra) !== false) {
                return $categoria;
            }
        }
    }
    
    return 'Outros';
}

// Função para processar arquivo CSV
function processarCSV($arquivo) {
    $transacoes = [];
    
    if (($handle = fopen($arquivo, "r")) !== FALSE) {
        // Pular BOM se existir
        $bom = fread($handle, 3);
        if ($bom != "\xEF\xBB\xBF") {
            rewind($handle);
        }
        
        $cabecalho = fgetcsv($handle, 1000, ',');
        
        // Verificar se o cabeçalho está correto
        if ($cabecalho && count($cabecalho) >= 3) {
            while (($linha = fgetcsv($handle, 1000, ',')) !== FALSE) {
                if (count($linha) >= 3) {
                    // Limpar e validar dados
                    $date = trim($linha[0]);
                    $title = trim($linha[1]);
                    $amount = str_replace(',', '.', trim($linha[2]));
                    
                    // Validar data
                    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                        continue;
                    }
                    
                    // Validar valor numérico
                    if (!is_numeric($amount)) {
                        continue;
                    }
                    
                    $amount = floatval($amount);
                    
                    $transacao = [
                        'date' => $date,
                        'title' => $title,
                        'amount' => $amount,
                        'category' => classificarTransacao($title, $amount)
                    ];
                    $transacoes[] = $transacao;
                }
            }
        }
        fclose($handle);
    }
    
    return $transacoes;
}

// Processar requisição
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $response = ['success' => false, 'message' => '', 'data' => []];
    
    try {
        if (!isset($_FILES['csvFiles']) || empty($_FILES['csvFiles']['name'][0])) {
            throw new Exception('Nenhum arquivo selecionado.');
        }
        
        $arquivos = $_FILES['csvFiles'];
        $todasTransacoes = [];
        $arquivosProcessados = 0;
        
        for ($i = 0; $i < count($arquivos['name']); $i++) {
            // Validar erro de upload
            if ($arquivos['error'][$i] !== UPLOAD_ERR_OK) {
                throw new Exception('Erro no upload do arquivo: ' . $arquivos['name'][$i] . ' - Código: ' . $arquivos['error'][$i]);
            }
            
            // Validar tipo de arquivo
            $fileExtension = strtolower(pathinfo($arquivos['name'][$i], PATHINFO_EXTENSION));
            if ($fileExtension !== 'csv') {
                throw new Exception('Tipo de arquivo inválido: ' . $arquivos['name'][$i] . '. Apenas arquivos CSV são permitidos.');
            }
            
            // Validar tamanho
            if ($arquivos['size'][$i] > $maxFileSize) {
                throw new Exception('Arquivo muito grande: ' . $arquivos['name'][$i] . ' (' . round($arquivos['size'][$i] / 1024 / 1024, 2) . 'MB). Tamanho máximo: 5MB.');
            }
            
            // Validar se é um arquivo CSV real
            $fileContent = file_get_contents($arquivos['tmp_name'][$i]);
            if (strpos($fileContent, ',') === false) {
                throw new Exception('Arquivo não parece ser um CSV válido: ' . $arquivos['name'][$i]);
            }
            
            // Mover arquivo para uploads
            $fileName = uniqid() . '_' . preg_replace('/[^a-zA-Z0-9\._-]/', '_', $arquivos['name'][$i]);
            $filePath = $uploadDir . $fileName;
            
            if (!move_uploaded_file($arquivos['tmp_name'][$i], $filePath)) {
                throw new Exception('Erro ao salvar arquivo: ' . $arquivos['name'][$i]);
            }
            
            // Processar CSV
            $transacoes = processarCSV($filePath);
            $todasTransacoes = array_merge($todasTransacoes, $transacoes);
            $arquivosProcessados++;
            
            // Limpar arquivo temporário
            unlink($filePath);
        }
        
        if (empty($todasTransacoes)) {
            throw new Exception('Nenhuma transação válida encontrada nos arquivos.');
        }
        
        $response['success'] = true;
        $response['message'] = $arquivosProcessados . ' arquivo(s) processado(s) com sucesso! ' . count($todasTransacoes) . ' transações encontradas.';
        $response['data'] = $todasTransacoes;
        
    } catch (Exception $e) {
        $response['message'] = $e->getMessage();
        
        // Log do erro (opcional)
        error_log('Erro no processamento: ' . $e->getMessage());
    }
    
    // Garantir que a saída seja apenas JSON
    ob_clean();
    echo json_encode($response, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit;
}

// Se não for POST, retornar erro
http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Método não permitido']);
?>