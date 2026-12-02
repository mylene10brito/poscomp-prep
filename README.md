# POSCOMP Prep - Aplicativo de Estudos

## 📱 Sobre o Projeto
O **POSCOMP Prep** é um aplicativo mobile desenvolvido para auxiliar estudantes na preparação para o Exame Nacional para Ingresso na Pós-Graduação em Computação (POSCOMP). O app oferece um ambiente completo de estudos, incluindo resolução de questões, simulados cronometrados, revisão espaçada (SRS), gamificação com XP e um cronograma de estudos inteligente focado nas fraquezas do usuário.

## 🚀 Tecnologias Utilizadas
* **React Native** com **Expo** (SDK 58)
* **TypeScript** para tipagem estática e maior segurança do código.
* **React Navigation**: Para navegação entre telas (Stack e Bottom Tabs).
* **Expo SQLite**: Banco de dados local para persistência offline.
* **Expo Crypto**: Criptografia (Hash SHA-256) para armazenamento seguro de senhas.
* **Expo Haptics**: Feedback tátil para melhorar a experiência do usuário (UX).
* **React Native Chart Kit**: Para renderização de gráficos de desempenho no Dashboard.

## 🗄️ Modelo Lógico do Banco de Dados
O banco de dados é local (SQLite) e conta com as seguintes tabelas principais:
* `users`: Armazena dados de login (senha criptografada), XP, streak e metas diárias.
* `questions`: Banco de questões do POSCOMP (enunciado, opções, ano, matéria, imagem).
* `history`: Registro de cada tentativa de resposta do usuário.
* `exams`: Resultados dos simulados realizados.
* `review_queue`: Fila de revisão espaçada (SRS) baseada no Método de Leitner.
* `favorites`: Questões salvas pelo usuário.
* `study_plan_tasks`: Cronograma de estudos gerado automaticamente.
* `notebooks` e `notebook_questions`: Cadernos personalizados criados pelo usuário.

## ⚙️ Como Executar o Projeto

### Pré-requisitos
* Node.js instalado.
* Aplicativo Expo Go instalado no celular (versão SDK 58) ou emulador Android/iOS configurado.

### Passo a passo

**1. Clone o repositório**
```bash
git clone https://github.com/mylene10brito/poscomp-prep.git
cd poscomp-prep