Building image

docker build -t 801658275039.dkr.ecr.eu-west-1.amazonaws.com/ogcio/intranet:latest .


# pushing image

docker push 801658275039.dkr.ecr.eu-west-1.amazonaws.com/ogcio/intranet:latest


DATABASE_URL=postgres://main:password@${aws_db_instance.wagtail_db.address}:5432/main



resource "aws_instance" "wagtail" {
  ami                         = "ami-0c1bc246476a5572b" # Amazon Linux 2
  instance_type               = "t3.micro"
  associate_public_ip_address = true
  subnet_id                   = aws_subnet.public_a.id
  vpc_security_group_ids      = [aws_security_group.wagtail_sg.id]

  user_data = <<-EOF
    #!/bin/bash
    set -e

    # Update system & install Docker
    yum update -y
    amazon-linux-extras enable docker
    yum install -y docker
    systemctl enable docker
    systemctl start docker
    usermod -aG docker ec2-user

    # Install Docker Compose
    curl -L "https://github.com/docker/compose/releases/download/v2.29.2/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose

    # AWS CLI & ECR login
    yum install -y aws-cli jq
    aws ecr get-login-password --region eu-west-1 | docker login --username AWS --password-stdin 801658275039.dkr.ecr.eu-west-1.amazonaws.com

    # Setup project
    mkdir -p /home/ec2-user/wagtail
    cd /home/ec2-user/wagtail

    # Docker Compose
    cat > docker-compose.yml <<EOL
    services:
      wagtail:
        image: 801658275039.dkr.ecr.eu-west-1.amazonaws.com/ogcio/intranet:latest
        environment:
          DATABASE_URL: postgres://main:password@${aws_db_instance.wagtail_db.address}:5432/main
        ports:
          - "8000:8000"
        restart: always
    EOL

    # Start container
    docker-compose up -d
  EOF

  tags = {
    Name = "WagtailServer"
  }
}


services:
      wagtail:
        image: 801658275039.dkr.ecr.eu-west-1.amazonaws.com/ogcio/intranet:latest
        environment:
          DATABASE_URL:postgres://main:password@wagtaildb.cfnxv8n1hyk9.eu-west-1.rds.amazonaws.com:5432/main:
        ports:
          - "8000:8000"
        restart: always