**ĐẶC TẢ YÊU CẦU HỆ THỐNG**

**Website hỗ trợ học tập và ôn luyện các môn thi chính tốt nghiệp THPT\
Tích hợp AI phân tích kết quả học tập và đề xuất lộ trình ôn tập cá nhân
hóa**

*Tài liệu đặc tả yêu cầu và định hướng tích hợp AI*

# 1. Tổng quan đề tài

Hệ thống được xây dựng nhằm hỗ trợ học sinh ôn luyện các môn thi chính
tốt nghiệp THPT thông qua ngân hàng câu hỏi, bài kiểm tra, chấm điểm,
theo dõi lịch sử học tập và phân tích năng lực theo từng môn/chủ đề.
Trọng tâm của đề tài là mô-đun AI có khả năng phân tích dữ liệu học tập,
xác định chủ đề còn yếu, dự đoán mức độ thành thạo và đề xuất lộ trình
ôn tập cá nhân hóa.

Định hướng triển khai ưu tiên sử dụng dữ liệu học tập thực tế kết hợp
Machine Learning/Knowledge Tracing và Recommendation Engine. LLM được sử
dụng ở lớp giải thích, lập kế hoạch và trợ giảng; không nên để LLM tự
quyết định điểm năng lực hoặc khuyến nghị mà không dựa trên dữ liệu phân
tích.

# 2. Mục tiêu hệ thống

- Cung cấp môi trường luyện tập và thi thử trực tuyến cho học sinh.

- Quản lý câu hỏi theo môn học, chủ đề và mức độ khó.

- Tự động chấm điểm, lưu lịch sử và phân tích kết quả học tập.

- Xây dựng hồ sơ năng lực học tập theo từng chủ đề.

- Phát hiện chủ đề yếu, kiến thức chưa ổn định và vấn đề về tốc độ làm
  bài.

- Đề xuất nội dung, số lượng câu hỏi và lịch ôn tập phù hợp với từng học
  sinh.

- Sinh lộ trình học tập cá nhân hóa và điều chỉnh lộ trình dựa trên kết
  quả mới.

- Tích hợp LLM/RAG để giải thích kết quả và hỗ trợ học sinh khi cần.

# 3. Phạm vi chức năng chính

  -----------------------------------------------------------------------
  **Nhóm chức năng**      **Mô tả**               **Mức độ**
  ----------------------- ----------------------- -----------------------
  Tài khoản               Đăng ký, đăng nhập,     Bắt buộc
                          đăng xuất, quản lý      
                          thông tin cá nhân       

  Môn học                 Quản lý môn, chương/chủ Bắt buộc
                          đề kiến thức            

  Ngân hàng câu hỏi       Câu hỏi, đáp án, giải   Bắt buộc
                          thích, chủ đề, độ khó   

  Luyện tập               Làm quiz, làm theo chủ  Bắt buộc
                          đề, ghi nhận từng lần   
                          trả lời                 

  Thi thử                 Tạo/làm đề và tự động   Bắt buộc
                          chấm điểm               

  Kết quả                 Điểm số, tỷ lệ đúng,    Bắt buộc
                          thời gian, lịch sử      

  Learning Analytics      Phân tích năng lực và   Rất quan trọng
                          tiến bộ theo chủ đề     

  AI Recommendation       Xác định ưu tiên và đề  Trọng tâm
                          xuất nội dung học       

  Learning Path           Sinh lộ trình ôn tập cá Trọng tâm
                          nhân hóa                

  LLM Assistant           Giải thích, lập kế      Giai đoạn mở rộng
                          hoạch, hỗ trợ hỏi đáp   

  RAG                     Tra cứu tài liệu học    Giai đoạn mở rộng
                          tập làm ngữ cảnh cho    
                          LLM                     
  -----------------------------------------------------------------------

# 4. Yêu cầu chức năng chi tiết

  -----------------------------------------------------------------------
  **ID**                  **Chức năng**           **Đặc tả**
  ----------------------- ----------------------- -----------------------
  FR-01                   Quản lý tài khoản       Hệ thống cho phép người
                                                  học đăng ký, đăng nhập,
                                                  đăng xuất và cập nhật
                                                  hồ sơ.

  FR-02                   Quản lý môn/chủ đề      Hệ thống tổ chức nội
                                                  dung theo môn,
                                                  chương/chủ đề và mức độ
                                                  khó.

  FR-03                   Luyện tập               Người học có thể làm
                                                  câu hỏi theo môn, chủ
                                                  đề hoặc đề được hệ
                                                  thống tạo.

  FR-04                   Ghi nhận attempt        Sau mỗi câu trả lời, hệ
                                                  thống lưu câu hỏi, chủ
                                                  đề, độ khó, đúng/sai,
                                                  thời gian và lần thử.

  FR-05                   Chấm điểm               Hệ thống tự động chấm
                                                  và lưu kết quả bài làm.

  FR-06                   Thống kê                Hiển thị điểm,
                                                  accuracy, thời gian
                                                  trung bình, tiến bộ và
                                                  kết quả theo chủ đề.

  FR-07                   Topic Mastery           Tính mức độ thành thạo
                                                  của học sinh đối với
                                                  từng chủ đề.

  FR-08                   Phát hiện điểm yếu      Xác định chủ đề có
                                                  mastery thấp, kết quả
                                                  giảm hoặc kiến thức
                                                  chưa ổn định.

  FR-09                   Dự đoán năng lực        ML model dự đoán trạng
                                                  thái năng lực/điểm số
                                                  hoặc xác suất trả lời
                                                  đúng.

  FR-10                   Recommendation Engine   Xếp ưu tiên nội dung
                                                  cần học dựa trên năng
                                                  lực, độ quan trọng và
                                                  lịch sử học.

  FR-11                   Lộ trình cá nhân        Sinh kế hoạch học theo
                                                  ngày/tuần, gồm chủ đề,
                                                  số câu, độ khó và hoạt
                                                  động.

  FR-12                   Điều chỉnh lộ trình     Cập nhật khuyến nghị
                                                  sau khi có kết quả học
                                                  tập mới.

  FR-13                   AI giải thích           LLM giải thích vì sao
                                                  hệ thống đưa ra khuyến
                                                  nghị và hướng dẫn học
                                                  tập.

  FR-14                   AI Tutor/RAG            LLM có thể trả lời câu
                                                  hỏi dựa trên tài liệu
                                                  kiến thức được truy
                                                  xuất.
  -----------------------------------------------------------------------

# 5. Dữ liệu đầu vào cho AI

Dữ liệu nên được lưu ở cấp độ từng câu hỏi thay vì chỉ lưu tổng điểm của
một bài.

  -----------------------------------------------------------------------
  **Trường dữ liệu**                  **Ý nghĩa**
  ----------------------------------- -----------------------------------
  student_id                          Định danh học sinh

  question_id                         Định danh câu hỏi

  subject_id/topic_id                 Môn và chủ đề kiến thức

  difficulty                          Mức độ khó của câu hỏi

  is_correct                          Kết quả đúng/sai

  answer_time                         Thời gian trả lời

  attempt_number                      Số lần thử

  created_at                          Thời điểm thực hiện
  -----------------------------------------------------------------------

# 6. Các chỉ số AI cần phân tích

  -----------------------------------------------------------------------
  **Chỉ số**                          **Mô tả**
  ----------------------------------- -----------------------------------
  Accuracy                            Tỷ lệ trả lời đúng của học sinh.

  Topic Mastery                       Mức độ thành thạo đối với từng chủ
                                      đề.

  Difficulty Performance              Hiệu quả theo từng mức độ khó.

  Average Response Time               Thời gian trả lời trung bình.

  Consistency                         Mức ổn định của kết quả qua nhiều
                                      lần học.

  Retention                           Khả năng duy trì kiến thức qua thời
                                      gian.

  Recent Performance                  Kết quả gần đây, ưu tiên hơn dữ
                                      liệu quá cũ.

  Target Gap                          Khoảng cách giữa năng lực hiện tại
                                      và mục tiêu điểm.
  -----------------------------------------------------------------------

# 7. Kiến trúc AI đề xuất

Kiến trúc nên tách AI thành các lớp để dễ phát triển và đánh giá:

- Dữ liệu học tập → Feature Engineering → Learning Analytics.

- Learning Analytics → ML/Knowledge Tracing → trạng thái năng lực học
  sinh.

- Trạng thái năng lực + mục tiêu + thời gian còn lại → Recommendation
  Engine.

- Recommendation Engine → Personalized Learning Path.

- Kết quả phân tích → LLM để giải thích, lập kế hoạch và giao tiếp với
  người học.

- Nếu cần AI Tutor → RAG truy xuất tài liệu → LLM tạo câu trả lời có ngữ
  cảnh.

# 8. Chiến lược phát triển và huấn luyện AI

Không nên bắt đầu bằng việc huấn luyện một mô hình ngôn ngữ lớn. Hệ
thống cần tích lũy dữ liệu học tập có cấu trúc trước, sau đó phát triển
AI theo các tầng.

  -----------------------------------------------------------------------
  **Tầng**                            **Định hướng**
  ----------------------------------- -----------------------------------
  Tầng 1 -- Rule-based                Dùng ngưỡng mastery để tạo
                                      baseline. Ví dụ mastery \< 50% là
                                      ưu tiên cao; 50--70% là cần củng
                                      cố; ≥70% là duy trì. Đây là
                                      baseline để so sánh.

  Tầng 2 -- Machine Learning          Sử dụng feature như accuracy,
                                      average time, difficulty, attempt
                                      count, recent accuracy, topic
                                      mastery và days since last practice
                                      để dự đoán năng lực hoặc khả năng
                                      trả lời đúng.

  Tầng 3 -- Knowledge Tracing         Có thể nghiên cứu Bayesian
                                      Knowledge Tracing hoặc Deep
                                      Knowledge Tracing để theo dõi trạng
                                      thái kiến thức qua chuỗi câu hỏi.

  Tầng 4 -- LLM                       Dùng LLM để giải thích kết quả,
                                      sinh kế hoạch học, hỗ trợ hỏi đáp
                                      và chuyển kết quả phân tích thành
                                      ngôn ngữ dễ hiểu.
  -----------------------------------------------------------------------

# 9. Recommendation Engine

Recommendation Engine là thành phần trung tâm của đề tài. Nó nhận trạng
thái học tập của học sinh và tạo danh sách chủ đề/hoạt động có mức ưu
tiên.

Các yếu tố có thể dùng để tính priority_score:

- Mastery thấp.

- Độ quan trọng của chủ đề đối với nội dung ôn thi.

- Khoảng cách giữa điểm hiện tại và mục tiêu.

- Thời gian kể từ lần ôn gần nhất.

- Xu hướng kết quả gần đây.

- Mức độ khó mà học sinh đang gặp khó khăn.

- Thời gian còn lại đến kỳ thi.

Output có thể gồm: topic, priority_score, recommendation_type, số buổi
đề xuất, số câu hỏi, mức độ khó và lý do khuyến nghị.

# 10. Lộ trình ôn tập cá nhân hóa

Ví dụ cấu trúc lộ trình 7 ngày:

  -----------------------------------------------------------------------
  **Ngày**                **Chủ đề**              **Hoạt động**
  ----------------------- ----------------------- -----------------------
  Ngày 1                  Mũ -- Logarit           Ôn kiến thức + 20 câu
                                                  cơ bản

  Ngày 2                  Mũ -- Logarit           20 câu trung bình +
                                                  phân tích lỗi

  Ngày 3                  Hàm số                  20 câu luyện tập

  Ngày 4                  Mũ -- Logarit           Quiz đánh giá lại

  Ngày 5                  Hình học                Ôn + 15 câu

  Ngày 6                  Chủ đề yếu nhất         Bài luyện thích ứng

  Ngày 7                  Tổng hợp                Đề kiểm tra và cập nhật
                                                  mastery
  -----------------------------------------------------------------------

# 11. Tích hợp LLM và RAG

LLM không nên thay thế mô hình phân tích. Kết quả ML/Recommendation được
đưa vào LLM dưới dạng dữ liệu có cấu trúc để LLM giải thích và trình
bày.

RAG phù hợp cho AI Tutor:

1.  Thu thập tài liệu học tập, công thức, kiến thức và lời giải được
    kiểm duyệt.

2.  Chia tài liệu thành các đoạn nhỏ.

3.  Tạo embedding và lưu vector.

4.  Khi học sinh hỏi, truy xuất các đoạn liên quan.

5.  Đưa context cùng câu hỏi vào LLM.

6.  Trả lời kèm nguồn/ngữ cảnh phù hợp.

# 12. Kiến trúc công nghệ đề xuất

  -----------------------------------------------------------------------
  **Thành phần**                      **Công cụ**
  ----------------------------------- -----------------------------------
  Frontend                            React / Vite

  Backend                             Spring Boot, Spring Data JPA

  Database                            PostgreSQL

  AI Service                          Python + FastAPI

  ML                                  scikit-learn; PyTorch khi cần Deep
                                      Knowledge Tracing

  Data Processing                     pandas, NumPy

  Vector Search                       pgvector trên PostgreSQL hoặc
                                      vector database

  LLM                                 API của OpenAI/Gemini/Claude hoặc
                                      mô hình phù hợp

  RAG                                 LangChain hoặc LlamaIndex

  Cache/Queue                         Redis nếu cần
  -----------------------------------------------------------------------

# 13. Thiết kế dữ liệu AI

  -----------------------------------------------------------------------
  **Bảng**                            **Mục đích**
  ----------------------------------- -----------------------------------
  student_learning_profiles           Hồ sơ học tập tổng hợp của học
                                      sinh.

  student_question_attempts           Lịch sử trả lời từng câu hỏi.

  student_topic_statistics            Accuracy, mastery, average time,
                                      retention theo chủ đề.

  ai_predictions                      Kết quả dự đoán của ML model.

  learning_recommendations            Các khuyến nghị và priority score.

  learning_paths                      Thông tin lộ trình cá nhân.

  learning_path_items                 Các hoạt động cụ thể trong lộ
                                      trình.

  ai_interactions                     Lịch sử tương tác với AI Tutor/LLM.
  -----------------------------------------------------------------------

# 14. API chính đề xuất

  -------------------------------------------------------------------------------
  **Method**              **Endpoint**                    **Mục đích**
  ----------------------- ------------------------------- -----------------------
  GET                     /api/learning/analytics         Lấy phân tích học tập

  GET                     /api/learning/weak-topics       Lấy các chủ đề yếu

  GET                     /api/learning/recommendations   Lấy khuyến nghị

  POST                    /api/learning/generate-plan     Sinh lộ trình

  POST                    /ai/analyze-performance         Phân tích kết quả

  POST                    /ai/predict-mastery             Dự đoán mastery

  POST                    /ai/generate-recommendation     Tạo khuyến nghị

  POST                    /ai/chat                        AI Tutor
  -------------------------------------------------------------------------------

# 15. Dashboard AI

- Điểm hiện tại và điểm mục tiêu.

- Biểu đồ tiến bộ theo thời gian.

- Mastery theo môn/chủ đề.

- Top chủ đề yếu cần ưu tiên.

- Phân tích thời gian làm bài.

- Lộ trình 7 ngày/14 ngày/30 ngày.

- Lý do AI đưa ra khuyến nghị.

- Kết quả trước và sau khi áp dụng lộ trình.

# 16. Đánh giá hiệu quả AI

Để chứng minh AI có giá trị trong đồ án, cần có chỉ số đánh giá thay vì
chỉ trình diễn giao diện.

  -----------------------------------------------------------------------
  **Nhóm**                            **Chỉ số/Phương pháp**
  ----------------------------------- -----------------------------------
  Prediction                          Accuracy, Precision, Recall, F1
                                      hoặc MAE/RMSE tùy bài toán dự đoán.

  Recommendation                      Precision@K, Recall@K, mức độ phù
                                      hợp của chủ đề được đề xuất.

  Learning outcome                    So sánh accuracy/mastery trước và
                                      sau khi học theo lộ trình.

  Baseline                            So sánh AI với rule-based
                                      recommendation.

  User evaluation                     Khảo sát mức hữu ích, dễ hiểu và
                                      phù hợp của khuyến nghị.
  -----------------------------------------------------------------------

# 17. Lộ trình phát triển ưu tiên

  -----------------------------------------------------------------------
  **Phase**               **Mục tiêu**            **Công việc**
  ----------------------- ----------------------- -----------------------
  Phase 1                 Nền tảng                Authentication, môn
                                                  học, câu hỏi, quiz, đề
                                                  thi, chấm điểm.

  Phase 2                 Dữ liệu                 Lưu attempt từng câu,
                                                  topic, difficulty, thời
                                                  gian và lịch sử.

  Phase 3                 Analytics               Dashboard, accuracy,
                                                  topic mastery,
                                                  weak-topic detection.

  Phase 4                 Recommendation          Rule-based baseline →
                                                  priority score →
                                                  learning path.

  Phase 5                 Machine Learning        Feature engineering,
                                                  train/test, đánh giá
                                                  model.

  Phase 6                 LLM                     Giải thích, lập kế
                                                  hoạch, AI Tutor.

  Phase 7                 RAG                     Knowledge base,
                                                  embedding, retrieval và
                                                  trả lời có ngữ cảnh.
  -----------------------------------------------------------------------

# 18. Phạm vi tối thiểu để hoàn thành nhanh

Nếu thời gian hạn chế, nên hoàn thiện theo thứ tự: Question/Exam → lưu
dữ liệu từng câu → Learning Analytics → Topic Mastery → Recommendation
Engine → ML model → LLM → RAG. Không nên triển khai RAG hoặc chatbot
trước khi có dữ liệu và Recommendation Engine.

# 19. Định hướng phát triển mở rộng

- Knowledge Tracing nâng cao.

- Adaptive Testing: tự động điều chỉnh độ khó câu hỏi.

- Spaced Repetition: nhắc lại kiến thức theo lịch quên.

- Dự đoán điểm thi.

- Phát hiện kiến thức có nguy cơ bị quên.

- Tự động điều chỉnh lộ trình sau mỗi bài kiểm tra.

- AI Tutor riêng cho từng môn.

- Sinh câu hỏi bằng LLM kết hợp kiểm duyệt.

- Dashboard dành cho giáo viên/phụ huynh.

# 20. Kết luận

Trọng tâm của hệ thống nên là chuỗi dữ liệu: học sinh → câu hỏi → chủ đề
→ kết quả → phân tích năng lực → khuyến nghị → lộ trình cá nhân hóa.
Machine Learning/Knowledge Tracing chịu trách nhiệm phân tích và dự
đoán; Recommendation Engine chịu trách nhiệm lựa chọn nội dung và lịch
học; LLM chịu trách nhiệm giao tiếp, giải thích và hỗ trợ học tập. Cách
phân tầng này giúp hệ thống dễ triển khai, dễ đánh giá và thể hiện rõ
vai trò của AI trong đề tài thay vì chỉ tích hợp một chatbot.
