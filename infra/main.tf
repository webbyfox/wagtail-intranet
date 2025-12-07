provider "aws" {
region = "eu-west-1"
}

############ VPC + Public Subnets ############
resource "aws_vpc" "main" {
cidr_block           = "10.0.0.0/16"
enable_dns_support   = true
enable_dns_hostnames = true
tags = { Name = "wagtail-vpc" }
}

resource "aws_internet_gateway" "igw" {
vpc_id = aws_vpc.main.id
}

resource "aws_subnet" "public_a" {
vpc_id                  = aws_vpc.main.id
cidr_block              = "10.0.1.0/24"
map_public_ip_on_launch = true
availability_zone       = "eu-west-1a"
}

resource "aws_subnet" "public_b" {
vpc_id                  = aws_vpc.main.id
cidr_block              = "10.0.2.0/24"
map_public_ip_on_launch = true
availability_zone       = "eu-west-1b"
}

resource "aws_route_table" "public_rt" {
vpc_id = aws_vpc.main.id
  route { 
    cidr_block = "0.0.0.0/0"
     gateway_id = aws_internet_gateway.igw.id 
     }
}

resource "aws_route_table_association" "rt_public_a" {
subnet_id      = aws_subnet.public_a.id
route_table_id = aws_route_table.public_rt.id
}

resource "aws_route_table_association" "rt_public_b" {
subnet_id      = aws_subnet.public_b.id
route_table_id = aws_route_table.public_rt.id
}

############ Private Subnets (for RDS) ############
resource "aws_subnet" "private_a" {
vpc_id            = aws_vpc.main.id
cidr_block        = "10.0.3.0/24"
availability_zone = "eu-west-1a"
}

resource "aws_subnet" "private_b" {
vpc_id            = aws_vpc.main.id
cidr_block        = "10.0.4.0/24"
availability_zone = "eu-west-1b"
}

resource "aws_db_subnet_group" "db_subnets" {
name       = "wagtail-db-subnets"
subnet_ids = [aws_subnet.private_a.id, aws_subnet.private_b.id]
}

############ SECURITY GROUPS ############
resource "aws_security_group" "ec2_sg" {
name   = "wagtail-ec2-sg"
vpc_id = aws_vpc.main.id

ingress {
from_port   = 80
to_port     = 80
protocol    = "tcp"
cidr_blocks = ["0.0.0.0/0"]
}

ingress {
from_port   = 22
to_port     = 22
protocol    = "tcp"
cidr_blocks = ["0.0.0.0/0"]
}

egress {
from_port   = 0
to_port     = 0
protocol    = "-1"
cidr_blocks = ["0.0.0.0/0"]
}
}

resource "aws_security_group" "rds_sg" {
name   = "wagtail-rds-sg"
vpc_id = aws_vpc.main.id

ingress {
from_port       = 5432
to_port         = 5432
protocol        = "tcp"
security_groups = [aws_security_group.ec2_sg.id]
}

egress {
from_port   = 0
to_port     = 0
protocol    = "-1"
cidr_blocks = ["0.0.0.0/0"]
}
}

############ RDS POSTGRES ############
resource "aws_db_instance" "wagtail_db" {
identifier           = "wagtaildb"
allocated_storage    = 20
engine               = "postgres"
engine_version       = "15"
instance_class       = "db.t3.micro"
db_name              = "main"
username             = "main"
password             = "password"
skip_final_snapshot  = true

db_subnet_group_name   = aws_db_subnet_group.db_subnets.name
vpc_security_group_ids = [aws_security_group.rds_sg.id]
publicly_accessible    = false
}

############ EC2 INSTANCE (Wagtail Server) ############

resource "aws_instance" "wagtail" {
  ami                         = "ami-0c1bc246476a5572b" # Amazon Linux 2
  instance_type               = "t3.micro"
  associate_public_ip_address = true
  subnet_id                   = aws_subnet.public_a.id
  vpc_security_group_ids      = [aws_security_group.ec2_sg.id]

  user_data = <<-EOF
    #!/bin/bash
    sudo yum update -y

    # Install docker
    sudo amazon-linux-extras enable docker
    sudo yum install -y docker
    sudo systemctl start docker
    sudo systemctl enable docker
    sudo usermod -aG docker ec2-user

    # Install docker-compose
    sudo curl -L "https://github.com/docker/compose/releases/download/v2.29.2/docker-compose-$(uname -s)-$(uname -m)" \
      -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose

    # Install AWS CLI
    sudo yum install -y aws-cli jq

    # Login to ECR
    aws ecr get-login-password --region eu-west-1 | docker login --username AWS --password-stdin 801658275039.dkr.ecr.eu-west-1.amazonaws.com

    # Create docker-compose file
    mkdir -p /home/ec2-user/app
    cd /home/ec2-user/app

    cat > docker-compose.yml <<EOL
    version: "3.8"
    services:
      wagtail:
        image: 801658275039.dkr.ecr.eu-west-1.amazonaws.com/ogcio/intranet:latest
        environment:
          - ALLOWED_HOSTS: *
          - DATABASE_URL: postgres://wagtailuser:SuperSecurePassword123!@yourdb.example.com:5432/wagtail
        ports:
          - "8000:8000"
        restart: always
    EOL

    # Start container
    sudo docker-compose up -d
  EOF

  tags = {
    Name = "WagtailServer"
  }
}
############ OUTPUTS ############
output "ec2_public_ip" {
value = aws_instance.wagtail.public_ip
}

output "rds_endpoint" {
value = aws_db_instance.wagtail_db.address
}
